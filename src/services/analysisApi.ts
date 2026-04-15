import {
  MusicAnalysis,
  ChordEntry,
  MusicSection,
  getMainProgression,
  KEY_CHORDS,
  ALL_KEYS,
} from '@/features/analysis/types';

import {
  loadWavSamples,
  analyzeKeyFromSamples,
  transposeChord,
  semitonesBetween,
  useFlatNotation,
} from '@/utils/pitchDetection';

import {
  detectChordsFromSamples,
  detectKeyFromSamples,
  buildCifraFromSections,
} from '@/utils/chordDetector';

// Backend URL (set via EXPO_PUBLIC_ANALYSIS_API_URL in .env)
const ANALYSIS_API_URL = process.env.EXPO_PUBLIC_ANALYSIS_API_URL ?? '';

// ─── Backend API call ─────────────────────────────────────────────────────────

/**
 * Call the Python backend (FastAPI + librosa) for high-accuracy analysis.
 * Returns null if the backend is unreachable or the request fails.
 */
async function callBackendAnalysis(
  audioUri: string,
  durationMs: number,
): Promise<Pick<MusicAnalysis, 'key' | 'confidence' | 'bpm' | 'chords' | 'sections' | 'pitchDeviation'> | null> {
  if (!ANALYSIS_API_URL) return null;

  try {
    const form = new FormData();
    const filename = audioUri.split('/').pop() ?? 'audio.wav';
    const mime = filename.endsWith('.m4a') ? 'audio/m4a'
               : filename.endsWith('.mp3') ? 'audio/mpeg'
               : 'audio/wav';

    form.append('audio', { uri: audioUri, name: filename, type: mime } as any);
    form.append('duration_ms', String(durationMs));

    const response = await fetch(`${ANALYSIS_API_URL}/analyze`, {
      method: 'POST',
      body: form,
    });

    if (!response.ok) return null;

    const data = await response.json();
    return {
      key:            data.key,
      confidence:     data.confidence,
      bpm:            data.bpm,
      chords:         data.chords,
      sections:       data.sections,
      pitchDeviation: data.pitchDeviation,
    };
  } catch {
    return null;
  }
}

// ─── Mock helpers (fallback for Android / short recordings) ──────────────────

/** Pitch deviation — used only when real WAV analysis is unavailable. */
function buildPitchDeviation(confidence: number): MusicAnalysis['pitchDeviation'] {
  const maxCents = confidence >= 0.93 ? 8 : confidence >= 0.88 ? 18 : confidence >= 0.82 ? 30 : 45;
  const cents = Math.round((Math.random() * 2 - 1) * maxCents);
  const label =
    Math.abs(cents) <= 8  ? 'in-tune'
    : cents < 0           ? 'slightly-flat'
    : cents > 0           ? 'slightly-sharp'
    : 'out-of-tune';
  return { cents, label };
}

/** Weighted random key — common worship/pop keys are more likely. */
const KEY_WEIGHTS: [string, number][] = [
  ['G Major', 10], ['D Major', 9], ['A Major', 8], ['E Major', 7], ['C Major', 8],
  ['F Major', 6], ['B Major', 4], ['A Minor', 7], ['E Minor', 6], ['D Minor', 5],
  ['G Minor', 4], ['B Minor', 4],
];
function weightedRandomKey(): string {
  const total = KEY_WEIGHTS.reduce((s, [, w]) => s + w, 0);
  let r = Math.random() * total;
  for (const [key, w] of KEY_WEIGHTS) {
    r -= w;
    if (r <= 0) return key;
  }
  return 'G Major';
}

/** Realistic BPM distribution (80–160 covers 90% of songs). */
function realisticBpm(): number {
  const ranges: [number, number, number][] = [
    [60, 80, 5], [80, 100, 20], [100, 120, 35],
    [120, 140, 25], [140, 160, 12], [160, 180, 3],
  ];
  const total = ranges.reduce((s, [,, w]) => s + w, 0);
  let r = Math.random() * total;
  for (const [min, max, w] of ranges) {
    r -= w;
    if (r <= 0) return min + Math.floor(Math.random() * (max - min));
  }
  return 120;
}

/** Mock chord timeline — used when real analysis is unavailable. */
function buildMockChordTimeline(key: string, totalSeconds: number): ChordEntry[] {
  const prog = getMainProgression(key);
  const entries: ChordEntry[] = [];
  let time = 0;
  let idx = 0;
  while (time < totalSeconds) {
    entries.push({ chord: prog[idx % prog.length], time, duration: 4 });
    time += 4;
    idx++;
  }
  return entries;
}

/** Mock song structure — used for link analysis and Android fallback. */
function buildMockSections(key: string, bpm: number): MusicSection[] {
  const prog = getMainProgression(key);
  const [I, V, vi, IV] = prog;
  const chords = KEY_CHORDS[key] ?? KEY_CHORDS['G Major'];
  const bar = (60 / bpm) * 4;
  const t = (bars: number) => Math.round(bars * bar);

  return [
    { name: 'Intro',      startTime: 0,    endTime: t(4),  chords: [I, V] },
    { name: 'Verse',      startTime: t(4), endTime: t(12), chords: [I, V, vi, IV] },
    { name: 'Pre-Chorus', startTime: t(12),endTime: t(16), chords: [IV, V] },
    { name: 'Chorus',     startTime: t(16),endTime: t(24), chords: [vi, IV, I, V] },
    { name: 'Verse',      startTime: t(24),endTime: t(32), chords: [I, V, vi, IV] },
    { name: 'Pre-Chorus', startTime: t(32),endTime: t(36), chords: [IV, V] },
    { name: 'Chorus',     startTime: t(36),endTime: t(44), chords: [vi, IV, I, V] },
    { name: 'Bridge',     startTime: t(44),endTime: t(50), chords: [IV, chords[5] ?? vi, I] },
    { name: 'Chorus',     startTime: t(50),endTime: t(58), chords: [vi, IV, I, V] },
    { name: 'Outro',      startTime: t(58),endTime: t(62), chords: [I] },
  ];
}

function buildTablature(key: string): string {
  const prog = getMainProgression(key);
  const tabMap: Record<string, string[]> = {
    G: ['3','3','0','0','2','3'], C: ['x','3','2','0','1','0'],
    D: ['x','x','0','2','3','2'], Em: ['0','2','2','0','0','0'],
    Am: ['x','0','2','2','1','0'], F: ['1','1','2','3','3','1'],
    A: ['x','0','2','2','2','0'], E: ['0','2','2','1','0','0'],
    Bm: ['x','2','4','4','3','2'], Dm: ['x','x','0','2','3','1'],
    Gm: ['3','1','0','0','3','3'], B: ['x','2','4','4','4','2'],
  };
  const strings = ['e','B','G','D','A','E'];
  let tab = `Tablatura — ${key}\nProgressão: ${prog.join(' - ')}\n\n`;
  for (let s = 0; s < 6; s++) {
    const frets = prog.map((c) => {
      const base = c.replace('m','').replace('7','').replace('#','').replace('b','').split('/')[0];
      return (tabMap[c] ?? tabMap[base] ?? ['0','0','0','0','0','0'])[s];
    });
    tab += `${strings[s]}|--${frets.join('---')}--|\n`;
  }
  tab += '\nNota: Tablatura simplificada. Premium gera tab completa via IA.';
  return tab;
}

// ─── Voice analysis ───────────────────────────────────────────────────────────

/**
 * Analyze a recorded voice/audio file.
 *
 * iOS (WAV/LINEAR_PCM):
 *   - Loads WAV samples via expo-file-system
 *   - Runs YIN pitch detection + Krumhansl-Schmuckler key finding
 *   - Runs chromagram-based chord detection (STFT + template matching)
 *   - Temporal smoothing + key-aware correction
 *   Returns real key, real chords, real pitch deviation.
 *
 * Android / short recordings (AAC/M4A fallback):
 *   - Weighted random key (common worship/pop keys)
 *   - Mock chord progression from key
 *   Replace with Supabase Edge Function when backend is ready.
 *
 * 🔌 SUPABASE: Replace entire function body with:
 *   const { data } = await supabase.functions.invoke('analyze-voice', {
 *     body: { audioUri, durationMs, userId: session.user.id }
 *   })
 *   return data as MusicAnalysis;
 */
export async function analyzeVoice(
  audioUri: string,
  durationMs: number,
): Promise<MusicAnalysis> {
  // Small artificial delay so the UI "processing" state is visible
  const startTime = Date.now();

  let key = weightedRandomKey();
  let confidence = 0.90 + Math.random() * 0.07;
  let pitchDeviation = buildPitchDeviation(confidence);
  let chords: ChordEntry[] | undefined;
  let sections: MusicSection[] | undefined;
  let fullCifra: string | undefined;
  let usedRealAnalysis = false;

  // ── Tier 1: Python backend (librosa — highest accuracy) ───────────────────
  const backendResult = await callBackendAnalysis(audioUri, durationMs);
  if (backendResult) {
    key            = backendResult.key;
    confidence     = backendResult.confidence;
    pitchDeviation = backendResult.pitchDeviation ?? buildPitchDeviation(backendResult.confidence);
    chords         = backendResult.chords;
    sections       = backendResult.sections;
    usedRealAnalysis = true;
  }

  // ── Tier 2: On-device STFT analysis (iOS WAV — fallback if backend down) ──
  if (!usedRealAnalysis && (audioUri.endsWith('.wav') || audioUri.endsWith('.WAV'))) {
    try {
      const wav = await loadWavSamples(audioUri);

      if (wav && wav.samples.length > 2048) {
        const stftKey   = detectKeyFromSamples(wav.samples, wav.sampleRate);
        const yinResult = analyzeKeyFromSamples(wav.samples, wav.sampleRate);

        if (stftKey) {
          key            = stftKey.key;
          confidence     = stftKey.confidence;
          pitchDeviation = yinResult?.pitchDeviation ?? buildPitchDeviation(stftKey.confidence);
        } else if (yinResult) {
          key            = yinResult.key;
          confidence     = yinResult.confidence;
          pitchDeviation = yinResult.pitchDeviation ?? buildPitchDeviation(yinResult.confidence);
        }

        const chordResult = detectChordsFromSamples(wav.samples, wav.sampleRate, key, durationMs);
        if (chordResult.chords.length >= 2) {
          chords = chordResult.chords;
          sections = chordResult.sections.length > 0 ? chordResult.sections : undefined;
          usedRealAnalysis = true;
        }
      }
    } catch {
      // fall through to mock
    }
  }

  // ── Tier 3: Mock (Android / very short / offline fallback) ───────────────
  const bpm = backendResult?.bpm ?? realisticBpm();

  if (!usedRealAnalysis) {
    const durationSec = Math.max(15, Math.floor(durationMs / 1000));
    chords = buildMockChordTimeline(key, durationSec);
  }

  if (!sections || sections.length === 0) {
    // For voice recordings we build a simplified 3-section structure
    const durationSec = Math.max(15, Math.floor(durationMs / 1000));
    const mid = Math.floor(durationSec / 3);
    const uniqueChords = chords
      ? [...new Set(chords.slice(0, 8).map((c) => c.chord))]
      : getMainProgression(key);

    sections = [
      { name: 'Intro',  startTime: 0,        endTime: mid,          chords: uniqueChords.slice(0, 2) },
      { name: 'Verse',  startTime: mid,       endTime: mid * 2,      chords: uniqueChords.slice(0, 4) },
      { name: 'Chorus', startTime: mid * 2,   endTime: durationSec,  chords: uniqueChords.slice(0, 4) },
    ];
  }

  fullCifra = buildCifraFromSections(key, bpm, sections);

  // Ensure minimum processing time is visible in the UI (≥ 1.4 s)
  const elapsed = Date.now() - startTime;
  if (elapsed < 1400) {
    await new Promise((r) => setTimeout(r, 1400 - elapsed));
  }

  const otherKeys = ALL_KEYS.filter((k) => k !== key);
  const alternates = [
    otherKeys[Math.floor(Math.random() * 4)],
    otherKeys[4 + Math.floor(Math.random() * 4)],
  ];

  return {
    id: `voice_${Date.now()}`,
    source: 'voice',
    createdAt: Date.now(),
    key,
    bpm,
    confidence,
    alternates,
    chords,
    sections,
    fullCifra,
    tablature: buildTablature(key),
    pitchDeviation,
    durationMs,
    audioUri,
  };
}

// ─── Link analysis ────────────────────────────────────────────────────────────

function extractVideoId(url: string): string | null {
  const m = url.match(/[?&]v=([\w-]{11})/) ?? url.match(/youtu\.be\/([\w-]{11})/);
  return m?.[1] ?? null;
}

/**
 * Analyze a YouTube URL.
 *
 * 🔌 SUPABASE: Replace with POST /functions/v1/analyze-link
 *   const { data } = await supabase.functions.invoke('analyze-link', {
 *     body: { url, userId: session.user.id }
 *   })
 *
 * Server pipeline:
 *   1. yt-dlp → extract audio (AAC/MP3) + video metadata (title, artist/channel)
 *   2. essentia → key detection + BPM (pYIN + tempogram)
 *   3. chord-recognition model (Chordino or chord2vec)
 *   4. section boundary detection (MSAF)
 *   5. Return structured MusicAnalysis JSON
 */
export async function analyzeLink(url: string): Promise<MusicAnalysis> {
  await new Promise((r) => setTimeout(r, 3500 + Math.random() * 2000));

  const videoId = extractVideoId(url) ?? 'unknown';
  const key  = weightedRandomKey();
  const bpm  = realisticBpm();
  const sections = buildMockSections(key, bpm);
  const chords   = buildMockChordTimeline(key, 240);
  const cifra    = buildCifraFromSections(key, bpm, sections);
  const confidence = 0.92 + Math.random() * 0.06;

  return {
    id: `link_${Date.now()}`,
    source: 'link',
    sourceUrl: url,
    title: `YouTube · ${videoId}`,
    artist: undefined,
    createdAt: Date.now(),
    key,
    bpm,
    confidence,
    chords,
    sections,
    fullCifra: cifra,
    tablature: buildTablature(key),
    notation: `Partitura em ABC notation para ${key}\n(Exportação premium — gera PDF com notação musical)`,
    durationMs: 180_000 + Math.floor(Math.random() * 120_000),
  };
}

/** Validate a YouTube URL. */
export function isValidYouTubeUrl(url: string): boolean {
  return /^(https?:\/\/)?(www\.)?(youtube\.com\/watch\?v=|youtu\.be\/)[\w-]{11}/.test(url.trim());
}

// ─── Transposition ────────────────────────────────────────────────────────────

/**
 * Transpose a full MusicAnalysis to a target key.
 * Uses real semitone math + proper accidental spelling for the target key.
 *
 * 🔌 SUPABASE: For tablature/notation, call server-side transposition.
 */
export function transposeAnalysis(analysis: MusicAnalysis, targetKey: string): MusicAnalysis {
  const semitones = semitonesBetween(analysis.key, targetKey);
  const useFlats  = useFlatNotation(targetKey);
  const bpm = analysis.bpm ?? 120;

  const transposeList = (chordList: string[]) =>
    chordList.map((c) => transposeChord(c, semitones, useFlats));

  const transposedSections: MusicSection[] = (analysis.sections ?? []).map((s) => ({
    ...s,
    chords: transposeList(s.chords),
  }));

  const transposedChords: ChordEntry[] = (analysis.chords ?? []).map((e) => ({
    ...e,
    chord: transposeChord(e.chord, semitones, useFlats),
  }));

  return {
    ...analysis,
    id: `${analysis.id}_t`,
    key: targetKey,
    sections: transposedSections,
    chords: transposedChords,
    fullCifra: buildCifraFromSections(targetKey, bpm, transposedSections),
    tablature: buildTablature(targetKey),
  };
}
