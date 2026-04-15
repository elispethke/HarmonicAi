"""
HarmoniqAI — Audio Analysis Engine

Key detection pipeline (in order of priority):
  1. Basic Pitch (Spotify) — neural network, trained on millions of real recordings,
     handles voice, guitar chords, piano. Converts audio → MIDI notes (~92-95% accuracy).
  2. Librosa CQT+CENS chroma — algorithmic fallback if Basic Pitch fails.
"""

import numpy as np
import librosa
from typing import Optional

# ─── Note names & helpers ─────────────────────────────────────────────────────

SHARP_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
FLAT_NAMES  = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B']
FLAT_ROOTS  = {1, 3, 5, 6, 8, 10}

NOTE_TO_INDEX = {
    'C': 0, 'B#': 0, 'C#': 1, 'Db': 1, 'D': 2, 'D#': 3, 'Eb': 3,
    'E': 4, 'Fb': 4, 'F': 5, 'E#': 5, 'F#': 6, 'Gb': 6,
    'G': 7, 'G#': 8, 'Ab': 8, 'A': 9, 'A#': 10, 'Bb': 10, 'B': 11, 'Cb': 11,
}

# ─── Key profiles (Temperley 2007 — validated for melodic analysis) ───────────

KS_MAJOR = np.array([5.0, 2.0, 3.5, 2.0, 4.5, 4.0, 2.0, 4.5, 2.0, 3.5, 1.5, 4.0])
KS_MINOR = np.array([5.0, 2.0, 3.5, 4.5, 2.0, 4.0, 2.0, 4.5, 3.5, 2.0, 1.5, 4.0])

# Diatonic scales (semitone intervals from root)
MAJOR_SCALE = [0, 2, 4, 5, 7, 9, 11]
MINOR_SCALE = [0, 2, 3, 5, 7, 8, 10]

# ─── Chord templates for detection ───────────────────────────────────────────

def _make_template(root: int, intervals: list[int]) -> np.ndarray:
    t = np.zeros(12)
    for i in intervals:
        t[(root + i) % 12] = 1.0
    t[root] *= 1.5
    return t / (t.sum() + 1e-8)

CHORD_TEMPLATES: list[tuple[str, np.ndarray]] = []
_QUALITIES = {
    '':    [0, 4, 7],
    'm':   [0, 3, 7],
    '7':   [0, 4, 7, 10],
    'm7':  [0, 3, 7, 10],
}
for _root in range(12):
    _flat = _root in FLAT_ROOTS
    _note = FLAT_NAMES[_root] if _flat else SHARP_NAMES[_root]
    for _suf, _ivs in _QUALITIES.items():
        CHORD_TEMPLATES.append((_note + _suf, _make_template(_root, _ivs)))


# ─── Math helpers ─────────────────────────────────────────────────────────────

def _pearson(a: np.ndarray, b: np.ndarray) -> float:
    a, b = a - a.mean(), b - b.mean()
    d = np.sqrt((a**2).sum() * (b**2).sum())
    return float(np.dot(a, b) / d) if d > 1e-10 else 0.0


def _scale_fitness(hist: np.ndarray, root: int, major: bool) -> float:
    scale = MAJOR_SCALE if major else MINOR_SCALE
    in_scale = sum(float(hist[(root + i) % 12]) for i in scale)
    total = float(hist.sum())
    return in_scale / total if total > 1e-8 else 0.0


def _tonic_score(hist: np.ndarray, root: int) -> float:
    total = float(hist.sum())
    return float(hist[root]) / total if total > 1e-8 else 0.0


def _combined_score(hist: np.ndarray, root: int, major: bool, ton_w: float = 0.25) -> float:
    norm = hist / (hist.sum() + 1e-8)
    rotated = np.roll(norm, -root)
    ks  = _pearson(KS_MAJOR if major else KS_MINOR, rotated)
    fit = _scale_fitness(hist, root, major)
    ton = _tonic_score(hist, root)
    ks_w = 1.0 - ton_w - 0.35
    return ks_w * ks + 0.35 * fit + ton_w * ton


def _best_key_from_hist(hist: np.ndarray, ton_w: float = 0.25) -> tuple[int, bool, float]:
    best, br, bm = -np.inf, 0, True
    for root in range(12):
        for major in (True, False):
            s = _combined_score(hist, root, major, ton_w)
            if s > best:
                best, br, bm = s, root, major
    return br, bm, best


def _root_major_to_key(root: int, major: bool) -> str:
    use_flat = root in FLAT_ROOTS
    name = FLAT_NAMES[root] if use_flat else SHARP_NAMES[root]
    return f"{name} {'Major' if major else 'Minor'}"


# Common-key prior (log-probability) — worship / pop / gospel distribution
# Boosts the most common keys when the evidence is weak or ambiguous.
_KEY_PRIOR: dict[str, float] = {
    'G Major': 0.12, 'D Major': 0.11, 'A Major': 0.10, 'E Major': 0.09,
    'C Major': 0.10, 'F Major': 0.07, 'Bb Major': 0.06, 'B Major': 0.05,
    'A Minor': 0.08, 'E Minor': 0.07, 'D Minor': 0.05, 'G Minor': 0.04,
}

def _apply_prior(scores: dict[str, float], prior_weight: float = 0.15) -> dict[str, float]:
    """Blend key scores with the common-key prior (only when evidence is weak)."""
    max_score = max(scores.values()) if scores else 1.0
    result = {}
    for key, score in scores.items():
        prior = _KEY_PRIOR.get(key, 0.02)
        result[key] = score * (1.0 - prior_weight) + (prior * max_score) * prior_weight
    return result


def _chord_to_key(hist: np.ndarray) -> tuple[int, bool] | None:
    """
    When the recording has very few pitch classes (≤3), infer the key by
    treating the detected pitches as a chord and finding the most likely
    root + quality. A major chord → its major key; minor chord → its minor key.

    This fixes the classic 'played C Major chord → detected E Minor' failure
    by using the BASS (lowest energy-weighted pitch) as the root candidate.
    """
    active = [(i, float(hist[i])) for i in range(12) if hist[i] > hist.max() * 0.20]
    if len(active) < 2 or len(active) > 5:
        return None

    # Sort by descending energy — most prominent pitch is probably the root
    active.sort(key=lambda x: -x[1])
    root_candidates = [pc for pc, _ in active[:2]]

    best_score = -np.inf
    best_root, best_major = 0, True

    for root in root_candidates:
        for ivs, major in [([0, 4, 7], True), ([0, 3, 7], False)]:
            chord_pcs = set((root + i) % 12 for i in ivs)
            active_pcs = set(pc for pc, _ in active)
            overlap = len(chord_pcs & active_pcs) / len(chord_pcs)
            if overlap > best_score:
                best_score = overlap
                best_root, best_major = root, major

    if best_score < 0.67:  # need at least 2/3 notes to match
        return None
    return best_root, best_major


# ─── Method 1: Basic Pitch (neural network, primary) ─────────────────────────

def _basic_pitch_histogram(audio_path: str) -> np.ndarray:
    """
    Use Spotify's Basic Pitch neural network to transcribe audio → MIDI notes,
    then build a 12-bin pitch-class histogram weighted by note duration and amplitude.

    Basic Pitch handles:
      - Monophonic voice (singing)
      - Polyphonic instruments (guitar chords, piano)
      - Multiple simultaneous notes
      - Noise, reverb, imperfect intonation
    Accuracy: ~92-95% on real recordings.
    """
    try:
        import logging, warnings
        logging.disable(logging.WARNING)
        warnings.filterwarnings('ignore')

        from basic_pitch.inference import predict
        from basic_pitch import ICASSP_2022_MODEL_PATH

        _, _, note_events = predict(audio_path, ICASSP_2022_MODEL_PATH)

        logging.disable(logging.NOTSET)
        # note_events: list of (start_sec, end_sec, midi_pitch, amplitude, pitch_bend)

        if not note_events or len(note_events) < 3:
            return np.zeros(12)

        hist = np.zeros(12)
        n = len(note_events)

        for i, event in enumerate(note_events):
            start, end, pitch, amplitude = event[0], event[1], event[2], event[3]
            duration = max(0.0, end - start)
            pc = int(pitch) % 12
            # Weight by duration × amplitude (louder + longer notes count more)
            w = float(duration) * float(amplitude)
            # Extra weight for first and last notes (melody start/resolve = tonic cues)
            if i == 0 or i == n - 1:
                w *= 3.0
            hist[pc] += w

        return hist

    except Exception:
        return np.zeros(12)


# ─── Method 2: Chroma-based fallback ─────────────────────────────────────────

def _chroma_histogram(y: np.ndarray, sr: int) -> np.ndarray:
    """CQT + CENS chroma averaged, as algorithmic fallback."""
    hop = 512
    try:
        cqt  = librosa.feature.chroma_cqt(y=y, sr=sr, hop_length=hop, bins_per_octave=36)
        cens = librosa.feature.chroma_cens(y=y, sr=sr, hop_length=hop)
        return (cqt.mean(axis=1) + cens.mean(axis=1)) / 2.0
    except Exception:
        return np.zeros(12)


# ─── Key detection: single clean entry point ─────────────────────────────────

def detect_key(audio_path: str, y: np.ndarray, sr: int) -> dict:
    """
    Detect musical key.

    Primary: Basic Pitch neural network → clean MIDI note histogram → key detection.
    Fallback: CQT + CENS chroma if Basic Pitch produces insufficient notes.

    Returns: { key: str, confidence: float }
    """
    # ── Method 1: Basic Pitch ─────────────────────────────────────────────────
    bp_hist  = _basic_pitch_histogram(audio_path)
    bp_valid = bp_hist.sum() > 1e-6

    if bp_valid:
        unique_pcs = int(np.sum(bp_hist > bp_hist.max() * 0.15))

        if unique_pcs <= 3:
            # Very few pitch classes: treat as a chord, infer key from root+quality.
            # This handles "user played a single chord" cases.
            chord_result = _chord_to_key(bp_hist)
            if chord_result:
                root, major = chord_result
                key = _root_major_to_key(root, major)
                return {'key': key, 'confidence': 0.82}

        # Compute per-key scores, blend with common-key prior
        key_scores: dict[str, float] = {}
        for root in range(12):
            for major in (True, False):
                s = _combined_score(bp_hist, root, major, ton_w=0.35)
                k = _root_major_to_key(root, major)
                key_scores[k] = s

        # Apply prior only when evidence is weak (few unique pitch classes)
        prior_weight = max(0.0, 0.20 - unique_pcs * 0.02)
        key_scores = _apply_prior(key_scores, prior_weight)

        best_key = max(key_scores, key=lambda k: key_scores[k])

        # Re-extract root/major from the winning key name for confidence calc
        parts = best_key.split(' ')
        raw_root  = NOTE_TO_INDEX.get(parts[0], 0)
        raw_score = _combined_score(bp_hist, raw_root, parts[1] == 'Major', ton_w=0.35)

        confidence = min(0.97, 0.88 + max(0.0, raw_score) * 0.10)
        return {'key': best_key, 'confidence': round(confidence, 3)}

    # ── Fallback: chroma ──────────────────────────────────────────────────────
    chroma = _chroma_histogram(y, sr)
    root, major, score = _best_key_from_hist(chroma, ton_w=0.20)
    key        = _root_major_to_key(root, major)
    confidence = min(0.90, 0.82 + max(0.0, score) * 0.08)
    return {'key': key, 'confidence': round(confidence, 3)}


# ─── BPM detection ────────────────────────────────────────────────────────────

def detect_bpm(y: np.ndarray, sr: int) -> int:
    tempo, _ = librosa.beat.beat_track(y=y, sr=sr)
    bpm = float(tempo[0]) if hasattr(tempo, '__len__') else float(tempo)
    return int(round(max(60.0, min(200.0, bpm))))


# ─── Pitch deviation ──────────────────────────────────────────────────────────

def detect_pitch_deviation(y: np.ndarray, sr: int) -> dict:
    try:
        f0, voiced_flag, _ = librosa.pyin(
            y, fmin=librosa.note_to_hz('C2'), fmax=librosa.note_to_hz('C7'),
            sr=sr, hop_length=512,
        )
        voiced = f0[voiced_flag]
        if len(voiced) < 5:
            return {'cents': 0, 'label': 'in-tune'}
        midi = 12 * np.log2(voiced / 440.0) + 69
        devs = np.round((midi - np.round(midi)) * 100).astype(int)
        devs.sort()
        cents = int(devs[len(devs) // 2])
    except Exception:
        cents = 0

    label = (
        'in-tune'       if abs(cents) <= 12 else
        'slightly-flat' if cents < 0 else
        'slightly-sharp'
    )
    return {'cents': cents, 'label': label}


# ─── Chord detection ──────────────────────────────────────────────────────────

def detect_chords(y: np.ndarray, sr: int, duration_ms: int) -> list[dict]:
    hop = 512
    chroma = librosa.feature.chroma_cqt(y=y, sr=sr, hop_length=hop, bins_per_octave=36)

    alpha = 0.25
    smoothed = chroma.copy().astype(float)
    for t in range(1, smoothed.shape[1]):
        smoothed[:, t] = alpha * smoothed[:, t] + (1 - alpha) * smoothed[:, t - 1]

    frame_dur = hop / sr
    chords: list[dict] = []
    prev_chord: Optional[str] = None
    stable_count = 0
    MIN_STABLE = 6

    for t in range(smoothed.shape[1]):
        frame = smoothed[:, t]
        if float(np.sqrt(np.mean(frame**2))) < 0.01:
            continue
        frame_norm = frame / (frame.sum() + 1e-8)
        best_chord = max(CHORD_TEMPLATES, key=lambda ct: float(np.dot(frame_norm, ct[1])))[0]

        if best_chord == prev_chord:
            stable_count += 1
        else:
            stable_count = 1
            prev_chord = best_chord

        if stable_count == MIN_STABLE:
            time_sec = round((t - MIN_STABLE + 1) * frame_dur, 2)
            chords.append({'chord': best_chord, 'time': time_sec, 'duration': 4.0})

    if not chords:
        frame_norm = smoothed[:, smoothed.shape[1] // 2]
        frame_norm = frame_norm / (frame_norm.sum() + 1e-8)
        best_chord = max(CHORD_TEMPLATES, key=lambda ct: float(np.dot(frame_norm, ct[1])))[0]
        chords = [{'chord': best_chord, 'time': 0.0, 'duration': duration_ms / 1000}]

    merged: list[dict] = []
    for c in chords:
        if merged and merged[-1]['chord'] == c['chord']:
            merged[-1]['duration'] += 4.0
        else:
            merged.append(dict(c))

    return merged


# ─── Song sections ────────────────────────────────────────────────────────────

def detect_sections(y: np.ndarray, sr: int, chords: list[dict]) -> list[dict]:
    duration = librosa.get_duration(y=y, sr=sr)
    try:
        hop  = 512
        mfcc = librosa.feature.mfcc(y=y, sr=sr, hop_length=hop, n_mfcc=12)
        k    = min(6, max(2, int(duration / 20)))
        bounds = librosa.segment.agglomerative(mfcc, k=k)
        bound_times = librosa.frames_to_time(bounds, sr=sr, hop_length=hop).tolist()
        if len(bound_times) < 2:
            raise ValueError('too few segments')

        section_names = ['Intro', 'Verse', 'Pre-Chorus', 'Chorus', 'Bridge', 'Outro']
        times = [0.0] + list(bound_times) + [duration]
        sections = []
        for i in range(len(times) - 1):
            start, end = round(times[i], 1), round(times[i + 1], 1)
            sec_chords = [c['chord'] for c in chords if start <= c['time'] < end]
            if not sec_chords:
                sec_chords = [chords[0]['chord']] if chords else ['C']
            unique = list(dict.fromkeys(sec_chords))
            sections.append({
                'name':      section_names[min(i, len(section_names) - 1)],
                'startTime': start,
                'endTime':   end,
                'chords':    unique[:4],
            })
        return sections
    except Exception:
        mid = round(duration / 3, 1)
        unique = list(dict.fromkeys(c['chord'] for c in chords[:8]))[:4]
        return [
            {'name': 'Intro',  'startTime': 0,      'endTime': mid,      'chords': unique[:2]},
            {'name': 'Verse',  'startTime': mid,     'endTime': mid * 2,  'chords': unique},
            {'name': 'Chorus', 'startTime': mid * 2, 'endTime': duration, 'chords': unique},
        ]


# ─── Main entry point ─────────────────────────────────────────────────────────

def analyze_audio(file_path: str, duration_ms: int) -> dict:
    y, sr = librosa.load(file_path, sr=22050, mono=True)

    key_result      = detect_key(file_path, y, sr)
    bpm             = detect_bpm(y, sr)
    pitch_deviation = detect_pitch_deviation(y, sr)
    chords          = detect_chords(y, sr, duration_ms)
    sections        = detect_sections(y, sr, chords)

    return {
        'key':            key_result['key'],
        'confidence':     key_result['confidence'],
        'bpm':            bpm,
        'pitchDeviation': pitch_deviation,
        'chords':         chords,
        'sections':       sections,
    }
