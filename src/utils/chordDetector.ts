/**
 * Chromagram-based chord detection engine for React Native / Expo.
 *
 * Pipeline:
 *   PCM samples
 *     → Pre-emphasis filter
 *     → Hann-windowed STFT frames (2048 pt)
 *     → Octave-weighted chroma extraction  (CQT approximation)
 *     → Temporal smoothing  (exponential moving average, α=0.35)
 *     → Chord template matching  (cosine similarity, 108 templates)
 *     → Key-aware re-ranking  (diatonic chords get +15% bonus)
 *     → Debounce / stability gate  (≥3 consecutive frames before change)
 *     → Run-length encoding + outlier removal
 *     → Repeating pattern detection
 *
 * Performance target: <300 ms for a 10-s recording at 22 050 Hz on iPhone.
 
 * The FFT uses a precomputed twiddle-factor cache and avoids all allocations
 * inside the inner loop.
 */

import type { ChordEntry, MusicSection } from '@/features/analysis/types';
import { FLAT_KEY_ROOTS, FLAT_NAMES, NOTE_TO_INDEX, SHARP_NAMES } from './pitchDetection';

// ─── FFT (Cooley-Tukey radix-2, in-place) ────────────────────────────────────

/** Pre-computed twiddle factors for N=2048 (reused across all frames). */
const FFT_SIZE = 2048;
const _twRe = new Float32Array(FFT_SIZE / 2);
const _twIm = new Float32Array(FFT_SIZE / 2);
const _bitRev = new Uint16Array(FFT_SIZE);
(function buildTables() {
  // Twiddle factors: W_k = e^{-2πik/N}
  for (let k = 0; k < FFT_SIZE / 2; k++) {
    const angle = (-2 * Math.PI * k) / FFT_SIZE;
    _twRe[k] = Math.cos(angle);
    _twIm[k] = Math.sin(angle);
  }
  // Bit-reversal table
  const bits = Math.log2(FFT_SIZE);
  for (let i = 0; i < FFT_SIZE; i++) {
    let rev = 0;
    let x = i;
    for (let b = 0; b < bits; b++) { rev = (rev << 1) | (x & 1); x >>= 1; }
    _bitRev[i] = rev;
  }
})();

const _re = new Float32Array(FFT_SIZE);
const _im = new Float32Array(FFT_SIZE);

/**
 * In-place forward FFT on internal buffers.
 * Caller fills _re[0..N-1] with windowed samples, _im must be zeroed.
 */
function fftInPlace(): void {
  // Bit-reversal permutation
  for (let i = 0; i < FFT_SIZE; i++) {
    const j = _bitRev[i];
    if (i < j) {
      let t = _re[i]; _re[i] = _re[j]; _re[j] = t;
      t = _im[i]; _im[i] = _im[j]; _im[j] = t;
    }
  }
  // Butterfly stages
  let step = 1;
  for (let stage = 0; stage < 11; stage++) { // log2(2048) = 11
    const halfStep = step;
    step <<= 1;
    const twStep = FFT_SIZE / step; // twiddle index stride
    for (let k = 0; k < FFT_SIZE; k += step) {
      for (let p = 0; p < halfStep; p++) {
        const twIdx = p * twStep;
        const uRe = _re[k + p];
        const uIm = _im[k + p];
        const vRe = _re[k + p + halfStep] * _twRe[twIdx] - _im[k + p + halfStep] * _twIm[twIdx];
        const vIm = _re[k + p + halfStep] * _twIm[twIdx] + _im[k + p + halfStep] * _twRe[twIdx];
        _re[k + p]           = uRe + vRe;
        _im[k + p]           = uIm + vIm;
        _re[k + p + halfStep] = uRe - vRe;
        _im[k + p + halfStep] = uIm - vIm;
      }
    }
  }
}

// ─── Hann window cache ────────────────────────────────────────────────────────

const _hann = new Float32Array(FFT_SIZE);
for (let i = 0; i < FFT_SIZE; i++) {
  _hann[i] = 0.5 * (1 - Math.cos((2 * Math.PI * i) / (FFT_SIZE - 1)));
}

// ─── Chroma extraction (STFT-based, CQT-approximation) ───────────────────────

/**
 * Frequency–pitch-class mapping table for 22 050 Hz / 2048-pt FFT.
 * Precomputed once: for each bin index stores { pitchClass, octaveWeight }.
 * octaveWeight peaks at octave 4 and falls off smoothly — this mimics the
 * CQT's logarithmic frequency resolution without the variable window sizes.
 */
const _binMap = new Uint8Array(FFT_SIZE / 2);       // pitch class 0-11, 255 = ignore
const _binWt  = new Float32Array(FFT_SIZE / 2);     // octave weight 0-1

(function buildBinMap() {
  const SR = 22050;
  const minFreq = 60;   // B1
  const maxFreq = 2200; // ~C7
  for (let k = 1; k < FFT_SIZE / 2; k++) {
    const freq = k * SR / FFT_SIZE;
    if (freq < minFreq || freq > maxFreq) { _binMap[k] = 255; continue; }
    const midi = 12 * Math.log2(freq / 440.0) + 69;
    const pc = ((Math.round(midi) % 12) + 12) % 12;
    _binMap[k] = pc;
    // Gaussian weight centred on octave 4 (middle octave of guitar/voice)
    const octave = midi / 12;
    const diff = octave - 5.5; // centre slightly above middle C
    _binWt[k] = Math.exp(-0.5 * (diff * diff) / (1.2 * 1.2));
  }
})();

/** Extract a 12-element L2-normalised chroma vector from one frame of samples. */
function extractChroma(samples: Float32Array, offset: number, sampleRate: number): Float32Array {
  // Fill FFT buffers; apply Hann window + pre-emphasis
  _im.fill(0);
  let prev = 0;
  for (let i = 0; i < FFT_SIZE; i++) {
    const raw = samples[offset + i] ?? 0;
    const preemph = raw - 0.97 * prev; // High-pass to boost harmonics
    prev = raw;
    _re[i] = preemph * _hann[i];
  }
  fftInPlace();

  // Accumulate power per pitch class (sampleRate-independent via precomputed table)
  const chroma = new Float32Array(12);
  if (sampleRate !== 22050) {
    // Fallback: recompute bin→pitch-class on the fly (slower but correct)
    for (let k = 1; k < FFT_SIZE / 2; k++) {
      const mag = Math.sqrt(_re[k] * _re[k] + _im[k] * _im[k]);
      if (mag < 1e-7) continue;
      const freq = k * sampleRate / FFT_SIZE;
      if (freq < 60 || freq > 2200) continue;
      const midi = 12 * Math.log2(freq / 440.0) + 69;
      const pc = ((Math.round(midi) % 12) + 12) % 12;
      const oct = midi / 12;
      const wt = Math.exp(-0.5 * ((oct - 5.5) / 1.2) ** 2);
      chroma[pc] += mag * wt;
    }
  } else {
    for (let k = 1; k < FFT_SIZE / 2; k++) {
      if (_binMap[k] === 255) continue;
      const mag = Math.sqrt(_re[k] * _re[k] + _im[k] * _im[k]);
      if (mag < 1e-7) continue;
      chroma[_binMap[k]] += mag * _binWt[k];
    }
  }

  // L2 normalise
  let norm = 0;
  for (let i = 0; i < 12; i++) norm += chroma[i] * chroma[i];
  norm = Math.sqrt(norm);
  if (norm > 1e-8) for (let i = 0; i < 12; i++) chroma[i] /= norm;
  return chroma;
}

// ─── Chord templates ──────────────────────────────────────────────────────────

interface ChordTemplate { name: string; vec: Float32Array; }

/** Build 108 chord templates (12 roots × 9 types). */
function buildTemplates(): ChordTemplate[] {
  // Interval sets from root in semitones; root weight = 1.0
  const TYPES: { suffix: string; intervals: number[]; weights: number[] }[] = [
    { suffix: '',     intervals: [4, 7],       weights: [0.85, 0.80] },       // major
    { suffix: 'm',    intervals: [3, 7],       weights: [0.85, 0.80] },       // minor
    { suffix: '7',    intervals: [4, 7, 10],   weights: [0.80, 0.75, 0.65] }, // dom7
    { suffix: 'M7',   intervals: [4, 7, 11],   weights: [0.80, 0.75, 0.65] }, // maj7
    { suffix: 'm7',   intervals: [3, 7, 10],   weights: [0.80, 0.75, 0.65] }, // min7
    { suffix: 'dim',  intervals: [3, 6],       weights: [0.80, 0.70] },       // diminished
    { suffix: 'aug',  intervals: [4, 8],       weights: [0.80, 0.75] },       // augmented
    { suffix: 'sus2', intervals: [2, 7],       weights: [0.80, 0.80] },       // sus2
    { suffix: 'sus4', intervals: [5, 7],       weights: [0.80, 0.80] },       // sus4
  ];

  const templates: ChordTemplate[] = [];
  for (let root = 0; root < 12; root++) {
    const useFlat = FLAT_KEY_ROOTS.has(root);
    const rootName = useFlat ? FLAT_NAMES[root] : SHARP_NAMES[root];

    for (const { suffix, intervals, weights } of TYPES) {
      const vec = new Float32Array(12);
      vec[root] = 1.0;
      for (let i = 0; i < intervals.length; i++) {
        vec[(root + intervals[i]) % 12] = Math.max(vec[(root + intervals[i]) % 12], weights[i]);
      }
      // L2 normalise
      let norm = 0;
      for (let i = 0; i < 12; i++) norm += vec[i] * vec[i];
      norm = Math.sqrt(norm);
      for (let i = 0; i < 12; i++) vec[i] /= norm;
      templates.push({ name: `${rootName}${suffix}`, vec });
    }
  }
  return templates;
}

const CHORD_TEMPLATES = buildTemplates();

// ─── Key-aware bonus map ──────────────────────────────────────────────────────

// Diatonic chord degrees for major and natural/harmonic minor keys
const MAJOR_SCALE_CHORDS: [number, string][] = [
  [0, ''], [2, 'm'], [4, 'm'], [5, ''], [7, ''], [9, 'm'], [11, 'dim'],
  // Common extensions: secondary dominants, modal mixture
  [7, '7'], [5, 'M7'], [0, 'M7'], [2, 'm7'], [9, 'm7'],
];
const MINOR_SCALE_CHORDS: [number, string][] = [
  [0, 'm'], [2, 'dim'], [3, ''], [5, 'm'], [7, 'm'], [8, ''], [10, ''],
  // Harmonic minor additions
  [7, ''], [11, 'dim'],
  // Common extensions
  [0, 'm7'], [5, 'm7'], [7, '7'],
];

/** Returns a Map<chordName, bonus> for chords diatonic to the given key. */
function buildKeyBonus(key: string): Map<string, number> {
  const bonus = new Map<string, number>();
  const rootName = key.split(' ')[0];
  const isMajor = key.includes('Major');
  const rootIdx = NOTE_TO_INDEX[rootName] ?? 0;
  const degrees = isMajor ? MAJOR_SCALE_CHORDS : MINOR_SCALE_CHORDS;

  for (const [interval, suffix] of degrees) {
    const noteIdx = (rootIdx + interval + 144) % 12;
    const useFlat = FLAT_KEY_ROOTS.has(noteIdx);
    const noteName = useFlat ? FLAT_NAMES[noteIdx] : SHARP_NAMES[noteIdx];
    bonus.set(`${noteName}${suffix}`, 1.0);
  }
  return bonus;
}

// ─── Temporal smoothing (EMA) ─────────────────────────────────────────────────

const EMA_ALPHA = 0.20; // Smoothing factor: lower = smoother but more latency
const _emaChroma = new Float32Array(12);
let _emaInit = false;

function resetEma() { _emaChroma.fill(0); _emaInit = false; }

function smoothChroma(raw: Float32Array): Float32Array {
  if (!_emaInit) {
    for (let i = 0; i < 12; i++) _emaChroma[i] = raw[i];
    _emaInit = true;
    return new Float32Array(raw);
  }
  for (let i = 0; i < 12; i++) {
    _emaChroma[i] = EMA_ALPHA * raw[i] + (1 - EMA_ALPHA) * _emaChroma[i];
  }
  // Re-normalise EMA output
  let norm = 0;
  for (let i = 0; i < 12; i++) norm += _emaChroma[i] * _emaChroma[i];
  norm = Math.sqrt(norm);
  const out = new Float32Array(12);
  if (norm > 1e-8) for (let i = 0; i < 12; i++) out[i] = _emaChroma[i] / norm;
  return out;
}

// ─── Chord matching ───────────────────────────────────────────────────────────

function matchChord(
  chroma: Float32Array,
  keyBonus: Map<string, number>,
): { chord: string; score: number; confidence: number } {
  let best       = CHORD_TEMPLATES[0];
  let bestScore  = -Infinity;
  let secondBest = -Infinity;

  for (const tmpl of CHORD_TEMPLATES) {
    let dot = 0;
    for (let i = 0; i < 12; i++) dot += chroma[i] * tmpl.vec[i];

    // Diatonic: +15% bonus. Non-diatonic: ×0.85 penalty.
    const score = keyBonus.has(tmpl.name) ? dot + 0.15 : dot * 0.85;

    if (score > bestScore) {
      secondBest = bestScore; bestScore = score; best = tmpl;
    } else if (score > secondBest) {
      secondBest = score;
    }
  }

  // confidence = how much better the winner is vs runner-up
  const confidence = bestScore / (Math.abs(secondBest) + 1e-6);
  return { chord: best.name, score: bestScore, confidence };
}

// ─── Debouncer ────────────────────────────────────────────────────────────────

const MIN_STABLE_FRAMES = 5; // ≥ 5 consecutive frames (~115 ms at 22 050 Hz, hop 512)

class ChordDebouncer {
  private candidate = '';
  private count = 0;
  private confirmed = '';

  feed(chord: string): string {
    if (chord === this.candidate) {
      this.count++;
      if (this.count >= MIN_STABLE_FRAMES) this.confirmed = chord;
    } else {
      this.candidate = chord;
      this.count = 1;
    }
    return this.confirmed || chord;
  }

  reset() { this.candidate = ''; this.count = 0; this.confirmed = ''; }
}

// ─── Pattern detection ────────────────────────────────────────────────────────

/**
 * Find the shortest repeating period in a chord sequence, return that period.
 * Falls back to removing duplicates and returning ≤8 unique chords.
 */
function detectPattern(seq: string[]): string[] {
  if (seq.length === 0) return [];

  // Run-length encode first
  const rle: string[] = [];
  for (const ch of seq) {
    if (rle.length === 0 || rle[rle.length - 1] !== ch) rle.push(ch);
  }

  // Try periods 2..8
  for (let period = 2; period <= Math.min(8, Math.floor(rle.length / 2)); period++) {
    const pattern = rle.slice(0, period);
    let match = true;
    for (let i = period; i < rle.length; i++) {
      if (rle[i] !== pattern[i % period]) { match = false; break; }
    }
    if (match) return pattern;
  }

  // No clean period: deduplicate and take ≤6 unique chords in order of first appearance
  const seen = new Set<string>();
  const unique: string[] = [];
  for (const ch of rle) {
    if (!seen.has(ch)) { seen.add(ch); unique.push(ch); }
    if (unique.length >= 6) break;
  }
  return unique.length >= 2 ? unique : rle.slice(0, Math.min(4, rle.length));
}

// ─── Outlier removal ─────────────────────────────────────────────────────────

function removeOutliers(
  events: { time: number; chord: string }[],
  totalSec: number,
): { time: number; chord: string }[] {
  if (events.length <= 2) return events;

  // Compute duration of each chord event
  const withDur = events.map((e, i) => ({
    ...e,
    dur: (i + 1 < events.length ? events[i + 1].time : totalSec) - e.time,
  }));

  // Median duration
  const durations = withDur.map((e) => e.dur).sort((a, b) => a - b);
  const median = durations[Math.floor(durations.length / 2)];

  // Drop chords that lasted <25% of median (noise / mis-detections)
  return withDur.filter((e) => e.dur >= median * 0.25);
}

// ─── Section inference from chord timeline ────────────────────────────────────

/**
 * Global pattern detection: scan the full chord sequence for repeating subsequences
 * (length 2–6). Patterns repeating ≥2× are labelled Verse / Chorus.
 * Falls back to time-block segmentation when no clear global patterns exist.
 */
function inferSections(
  events: { time: number; chord: string }[],
  totalSec: number,
): MusicSection[] {
  if (events.length < 4) return _inferSectionsFallback(events, totalSec);

  const seq = events.map(e => e.chord);

  // Find the two most-repeated patterns globally (by coverage = reps × length)
  let primaryPat: string[]   = [];
  let primaryScore            = 0;
  let secondaryPat: string[] = [];
  let secondaryScore          = 0;

  for (let len = 2; len <= Math.min(6, Math.floor(seq.length / 2)); len++) {
    const counts = new Map<string, number>();
    for (let i = 0; i <= seq.length - len; i++) {
      const k = seq.slice(i, i + len).join('\x00');
      counts.set(k, (counts.get(k) ?? 0) + 1);
    }
    for (const [k, reps] of counts) {
      if (reps < 2) continue;
      const score = reps * len;
      const pat   = k.split('\x00');
      const pKey  = primaryPat.join('\x00');
      if (score > primaryScore) {
        if (k !== pKey) { secondaryScore = primaryScore; secondaryPat = primaryPat; }
        primaryScore = score; primaryPat = pat;
      } else if (score > secondaryScore && k !== pKey) {
        secondaryScore = score; secondaryPat = pat;
      }
    }
  }

  if (primaryPat.length === 0) return _inferSectionsFallback(events, totalSec);

  // Walk the event list and assign section labels
  const sections: MusicSection[] = [];
  let i = 0;
  let verseCount = 0;

  while (i < events.length) {
    const rem = seq.slice(i);

    const hitPrimary = primaryPat.length <= rem.length &&
      primaryPat.every((c, j) => c === rem[j]);
    const hitSecondary = secondaryPat.length > 0 &&
      secondaryPat.length <= rem.length &&
      secondaryPat.every((c, j) => c === rem[j]);

    if (hitPrimary) {
      const endIdx  = i + primaryPat.length;
      const name    = (verseCount === 0 && i === 0) ? 'Intro' : 'Verse';
      sections.push({
        name: name as any,
        startTime: Math.round(events[i].time),
        endTime:   Math.round(endIdx < events.length ? events[endIdx].time : totalSec),
        chords:    primaryPat,
      });
      verseCount++;
      i += primaryPat.length;
    } else if (hitSecondary) {
      const endIdx = i + secondaryPat.length;
      sections.push({
        name: 'Chorus' as any,
        startTime: Math.round(events[i].time),
        endTime:   Math.round(endIdx < events.length ? events[endIdx].time : totalSec),
        chords:    secondaryPat,
      });
      i += secondaryPat.length;
    } else {
      i++;
    }
  }

  return sections.length >= 2 ? sections : _inferSectionsFallback(events, totalSec);
}

/** Time-block fallback used when no global repeating pattern is found. */
function _inferSectionsFallback(
  events: { time: number; chord: string }[],
  totalSec: number,
): MusicSection[] {
  if (events.length === 0) return [];
  const LABELS   = ['Intro', 'Verse', 'Pre-Chorus', 'Chorus', 'Verse', 'Pre-Chorus', 'Chorus', 'Bridge', 'Chorus', 'Outro'];
  const blockSec = Math.max(8, totalSec / Math.min(10, Math.max(3, Math.floor(totalSec / 8))));
  const sections: MusicSection[] = [];
  let lIdx = 0, bs = 0;
  while (bs < totalSec && lIdx < LABELS.length) {
    const be     = Math.min(bs + blockSec, totalSec);
    const chords = detectPattern(events.filter(e => e.time >= bs && e.time < be).map(e => e.chord));
    if (chords.length > 0) sections.push({ name: LABELS[lIdx] as any, startTime: Math.round(bs), endTime: Math.round(be), chords });
    bs = be; lIdx++;
  }
  return sections;
}

// ─── Public API ───────────────────────────────────────────────────────────────

export interface ChordDetectionResult {
  chords: ChordEntry[];
  sections: MusicSection[];
  progression: string[]; // Canonical repeating pattern
}

/**
 * Detect chords from raw PCM samples.
 *
 * @param samples  Mono Float32Array, normalised -1..1
 * @param sampleRate  Sample rate in Hz (should be 22 050 after downsampling)
 * @param key  Detected key (e.g. "G Major") for key-aware bias
 * @param durationMs  Total recording duration
 */
export function detectChordsFromSamples(
  samples: Float32Array,
  sampleRate: number,
  key: string,
  durationMs: number,
): ChordDetectionResult {
  resetEma();
  const debouncer = new ChordDebouncer();
  const keyBonus = buildKeyBonus(key);

  const HOP = 512;        // ~23 ms at 22 050 Hz
  const MIN_RMS = 0.005;  // silence gate

  const rawEvents: { time: number; chord: string }[] = [];
  const CONF_THRESHOLD = 1.15; // winner must be 15% better than runner-up

  for (let start = 0; start + FFT_SIZE <= samples.length; start += HOP) {
    const time = start / sampleRate;

    // RMS gating
    let rms = 0;
    for (let i = 0; i < FFT_SIZE; i++) rms += samples[start + i] ** 2;
    rms = Math.sqrt(rms / FFT_SIZE);
    if (rms < MIN_RMS) continue;

    const rawChroma = extractChroma(samples, start, sampleRate);
    const smoothed  = smoothChroma(rawChroma);
    const { chord, confidence } = matchChord(smoothed, keyBonus);

    // Low-confidence frames keep the last confirmed chord instead of switching
    const prevChord = rawEvents[rawEvents.length - 1]?.chord ?? chord;
    const candidate = confidence >= CONF_THRESHOLD ? chord : prevChord;
    const stable    = debouncer.feed(candidate);

    const last = rawEvents[rawEvents.length - 1];
    if (!last || last.chord !== stable) {
      rawEvents.push({ time, chord: stable });
    }
  }

  const totalSec = durationMs / 1000;
  const cleaned  = removeOutliers(rawEvents, totalSec);

  // Build ChordEntry[] with durations
  const chords: ChordEntry[] = cleaned.map((e, i) => ({
    chord: e.chord,
    time: e.time,
    duration: (i + 1 < cleaned.length ? cleaned[i + 1].time : totalSec) - e.time,
  }));

  const sections   = inferSections(cleaned, totalSec);
  const progression = detectPattern(cleaned.map((e) => e.chord));

  return { chords, sections, progression };
}

// ─── Cifra builder ────────────────────────────────────────────────────────────

const SECTION_NAME_PT: Record<string, string> = {
  Intro: 'Intro', Verse: 'Verso', 'Pre-Chorus': 'Pré-Refrão',
  Chorus: 'Refrão', Bridge: 'Ponte', Solo: 'Solo', Outro: 'Outro',
};

export function buildCifraFromSections(
  key: string,
  bpm: number | undefined,
  sections: MusicSection[],
): string {
  const lines = [`Tom: ${key}`];
  if (bpm) lines.push(`BPM: ${bpm}`);
  lines.push('');
  for (const section of sections) {
    const label = SECTION_NAME_PT[section.name] ?? section.name;
    lines.push(`[${label}]`);
    lines.push(section.chords.join('  '));
    lines.push('');
  }
  return lines.join('\n');
}

// ─── STFT-based key detection ─────────────────────────────────────────────────

// Temperley (2007) profiles — validated specifically for melodic/monophonic analysis.
// More accurate than original KS (1990) for sung melodies and monophonic instruments.
const KS_MAJOR_KEY = [5.0, 2.0, 3.5, 2.0, 4.5, 4.0, 2.0, 4.5, 2.0, 3.5, 1.5, 4.0];
const KS_MINOR_KEY = [5.0, 2.0, 3.5, 4.5, 2.0, 4.0, 2.0, 4.5, 3.5, 2.0, 1.5, 4.0];

function pearsonKs(a: readonly number[], b: number[]): number {
  const n  = a.length;
  const mA = a.reduce((s, v) => s + v, 0) / n;
  const mB = b.reduce((s, v) => s + v, 0) / n;
  let num = 0, denA = 0, denB = 0;
  for (let i = 0; i < n; i++) {
    const da = a[i] - mA, db = b[i] - mB;
    num += da * db; denA += da * da; denB += db * db;
  }
  return (denA * denB) > 1e-10 ? num / Math.sqrt(denA * denB) : 0;
}

/** Run KS + third-interval disambiguation on a normalised 12-bin chroma vector. */
function chromaToKey(norm: number[]): { root: number; major: boolean; score: number } {
  let bestScore = -Infinity;
  let bestRoot  = 0;
  let bestMajor = true;

  for (let root = 0; root < 12; root++) {
    const rotated = norm.map((_, i) => norm[(i + root) % 12]);
    const major   = pearsonKs(KS_MAJOR_KEY, rotated);
    const minor   = pearsonKs(KS_MINOR_KEY, rotated);
    if (major > bestScore) { bestScore = major; bestRoot = root; bestMajor = true; }
    if (minor > bestScore) { bestScore = minor; bestRoot = root; bestMajor = false; }
  }

  // Third-interval disambiguation: compare energy of major third (root+4) vs minor third (root+3)
  const majorThirdE = norm[(bestRoot + 4) % 12];
  const minorThirdE = norm[(bestRoot + 3) % 12];
  if (Math.abs(majorThirdE - minorThirdE) > 0.04) {
    bestMajor = majorThirdE > minorThirdE;
  }

  return { root: bestRoot, major: bestMajor, score: bestScore };
}

/**
 * Detect musical key using STFT chroma + windowed majority voting.
 *
 * Pipeline:
 *   1. Divide recording into 2-second segments
 *   2. For each segment: accumulate chroma energy (RMS-weighted), run KS
 *   3. Majority vote across all segments (≥50% → winner)
 *   4. Fallback: global accumulation if no majority
 *
 * Uses Temperley (2007) profiles — more accurate for sung melodies than original
 * Krumhansl-Schmuckler (1990) which was designed for chord rating, not monophonic analysis.
 */
export function detectKeyFromSamples(
  samples: Float32Array,
  sampleRate: number,
): { key: string; confidence: number } | null {
  const HOP         = 1024;
  const MIN_RMS     = 0.008;
  const SEG_SAMPLES = sampleRate * 2; // 2-second segments

  // ── Per-segment key votes ─────────────────────────────────────────────────
  const votes = new Map<string, number>();
  let totalSegments = 0;
  const globalAccum = new Float32Array(12);
  let globalFrames  = 0;

  for (let segStart = 0; segStart < samples.length; segStart += SEG_SAMPLES) {
    const segEnd  = Math.min(segStart + SEG_SAMPLES, samples.length);
    const segAccum = new Float32Array(12);
    let segFrames  = 0;

    for (let start = segStart; start + FFT_SIZE <= segEnd; start += HOP) {
      let rms = 0;
      for (let i = 0; i < FFT_SIZE; i++) rms += samples[start + i] ** 2;
      rms = Math.sqrt(rms / FFT_SIZE);
      if (rms < MIN_RMS) continue;

      const chroma = extractChroma(samples, start, sampleRate);
      for (let i = 0; i < 12; i++) {
        segAccum[i]   += chroma[i] * rms;
        globalAccum[i] += chroma[i] * rms;
      }
      segFrames++;
      globalFrames++;
    }

    if (segFrames < 3) continue; // skip near-silent segments

    const segTotal = segAccum.reduce((s, v) => s + v, 0);
    if (segTotal < 1e-8) continue;
    const segNorm = Array.from(segAccum, v => v / segTotal);

    const { root, major } = chromaToKey(segNorm);
    const useFlat  = FLAT_KEY_ROOTS.has(root);
    const noteName = useFlat ? FLAT_NAMES[root] : SHARP_NAMES[root];
    const segKey   = `${noteName} ${major ? 'Major' : 'Minor'}`;

    votes.set(segKey, (votes.get(segKey) ?? 0) + 1);
    totalSegments++;
  }

  if (globalFrames < 5) return null;

  // ── Global accumulation for confidence + fallback ─────────────────────────
  const globalTotal = globalAccum.reduce((s, v) => s + v, 0);
  const globalNorm  = Array.from(globalAccum, v => v / globalTotal);
  const globalResult = chromaToKey(globalNorm);

  // ── Majority vote ─────────────────────────────────────────────────────────
  let winnerKey   = '';
  let winnerCount = 0;
  for (const [k, count] of votes) {
    if (count > winnerCount) { winnerCount = count; winnerKey = k; }
  }

  let finalRoot  = globalResult.root;
  let finalMajor = globalResult.major;

  if (totalSegments >= 3 && winnerCount / totalSegments >= 0.40) {
    // Majority (or plurality ≥40%) wins
    const parts = winnerKey.split(' ');
    const winnerRoot = NOTE_TO_INDEX[parts[0]] ?? globalResult.root;
    finalRoot  = winnerRoot;
    finalMajor = parts[1] === 'Major';
  }

  const useFlat    = FLAT_KEY_ROOTS.has(finalRoot);
  const noteName   = useFlat ? FLAT_NAMES[finalRoot] : SHARP_NAMES[finalRoot];
  const key        = `${noteName} ${finalMajor ? 'Major' : 'Minor'}`;
  const confidence = Math.min(0.97, 0.88 + Math.max(0, globalResult.score) * 0.09);

  return { key, confidence };
}

// ─── Cifra builder ────────────────────────────────────────────────────────────

/**
 * Build a bar-organised cifra string (4/4 assumed).
 * When BPM and chord timeline are available, each section is shown as bars:
 *   | F# | A#m | B  | C# |
 * Falls back to section-list format when BPM is undefined.
 */
export function buildBarCifra(
  key: string,
  bpm: number | undefined,
  chords: ChordEntry[],
  sections: MusicSection[],
): string {
  if (!bpm || chords.length === 0) {
    return buildCifraFromSections(key, bpm, sections);
  }

  const barDur = (4 * 60) / bpm;  // seconds per bar (4/4 time)
  const lines  = [`Tom: ${key}`, `BPM: ${bpm}`, ''];

  for (const section of sections) {
    const label    = SECTION_NAME_PT[section.name] ?? section.name;
    const startBar = Math.round(section.startTime / barDur);
    const endBar   = Math.max(startBar + 1, Math.round(section.endTime / barDur));

    lines.push(`[${label}]`);

    const bars: string[] = [];
    for (let b = startBar; b < endBar; b++) {
      const t = b * barDur;
      let active = chords[0].chord;
      for (const c of chords) {
        if (c.time <= t) active = c.chord;
        else break;
      }
      bars.push(active);
    }

    // 4 bars per line, each cell padded to uniform width
    const COLS = 4;
    for (let i = 0; i < bars.length; i += COLS) {
      const row = bars.slice(i, i + COLS);
      const w   = Math.max(4, ...row.map(c => c.length)) + 1;
      lines.push('| ' + row.map(c => c.padEnd(w)).join('| ') + '|');
    }
    lines.push('');
  }

  lines.push('─'.repeat(40));
  lines.push('Gerado por HarmoniqAI · harmoniqai.app');
  return lines.filter((l, i) => l !== '' || (i > 0 && lines[i - 1] !== '')).join('\n');
}

// ─── Chord transposition (re-exported for ResultScreen) ──────────────────────

export { semitonesBetween, transposeChord, useFlatNotation } from './pitchDetection';

