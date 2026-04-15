/**
 * Real-time monophonic pitch detection and key finding.
 *
 * Pipeline:
 *   1. Parse WAV file (16-bit PCM) from expo-av recording
 *   2. Voice activity detection (skip silent windows)
 *   3. YIN algorithm (de Cheveigné & Kawahara 2002) on each 2048-sample window
 *   4. Build weighted chromatic note histogram
 *   5. Krumhansl-Schmuckler key-finding (Pearson correlation against key profiles)
 *   6. Compute pitch deviation (how in-tune the singing was)
 */

import * as FileSystem from 'expo-file-system';
import { MusicAnalysis } from '@/features/analysis/types';

// ─── Note names ───────────────────────────────────────────────────────────────

export const SHARP_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
export const FLAT_NAMES  = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];

export const NOTE_TO_INDEX: Record<string, number> = {
  'C': 0, 'B#': 0,
  'C#': 1, 'Db': 1,
  'D': 2,
  'D#': 3, 'Eb': 3,
  'E': 4, 'Fb': 4,
  'F': 5, 'E#': 5,
  'F#': 6, 'Gb': 6,
  'G': 7,
  'G#': 8, 'Ab': 8,
  'A': 9,
  'A#': 10, 'Bb': 10,
  'B': 11, 'Cb': 11,
};

// Root indices that prefer flat spellings: Db, Eb, F, Gb, Ab, Bb
export const FLAT_KEY_ROOTS = new Set([1, 3, 5, 6, 8, 10]);

// ─── Krumhansl-Schmuckler profiles ───────────────────────────────────────────

// Standard KS profiles (music psychology, 1990)
const KS_MAJOR = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88];
const KS_MINOR = [6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];

// ─── WAV parser ───────────────────────────────────────────────────────────────

function parseWav(bytes: Uint8Array): { samples: Float32Array; sampleRate: number } | null {
  if (bytes.length < 44) return null;

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

  const riff = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]);
  const wave = String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11]);
  if (riff !== 'RIFF' || wave !== 'WAVE') return null;

  let offset = 12;
  let sampleRate = 44100;
  let bitsPerSample = 16;
  let numChannels = 1;
  let dataOffset = -1;
  let dataSize = 0;

  while (offset + 8 <= bytes.length) {
    const id = String.fromCharCode(bytes[offset], bytes[offset + 1], bytes[offset + 2], bytes[offset + 3]);
    const size = view.getUint32(offset + 4, true);

    if (id === 'fmt ') {
      numChannels   = view.getUint16(offset + 10, true);
      sampleRate    = view.getUint32(offset + 12, true);
      bitsPerSample = view.getUint16(offset + 22, true);
    } else if (id === 'data') {
      dataOffset = offset + 8;
      dataSize   = Math.min(size, bytes.length - dataOffset);
      break;
    }

    offset += 8 + size + (size % 2 !== 0 ? 1 : 0);
  }

  if (dataOffset < 0 || dataSize < 2) return null;

  const bps          = Math.floor(bitsPerSample / 8);
  const totalSamples = Math.floor(dataSize / bps / numChannels);
  const scale        = bitsPerSample === 8 ? 128 : bitsPerSample === 16 ? 32768 : 2147483648;
  const samples      = new Float32Array(totalSamples);

  for (let i = 0; i < totalSamples; i++) {
    const pos = dataOffset + i * bps * numChannels;
    let v = 0;
    if (bitsPerSample === 8)       v = (view.getUint8(pos) - 128) / scale;
    else if (bitsPerSample === 16) v = view.getInt16(pos, true) / scale;
    else                           v = view.getInt32(pos, true) / scale;
    samples[i] = v;
  }

  return { samples, sampleRate };
}

// ─── YIN pitch detection ──────────────────────────────────────────────────────

function yinPitch(buffer: Float32Array, sampleRate: number): number | null {
  const N         = buffer.length;
  const half      = Math.floor(N / 2);
  const threshold = 0.10;

  // Cumulative mean normalized difference function
  const d = new Float32Array(half);
  d[0] = 1.0;
  let cumSum = 0;

  for (let tau = 1; tau < half; tau++) {
    let diff = 0;
    for (let j = 0; j < half; j++) {
      const delta = buffer[j] - buffer[j + tau];
      diff += delta * delta;
    }
    cumSum += diff;
    d[tau] = cumSum > 0 ? (diff * tau) / cumSum : 0;
  }

  // Find first tau below threshold (local minimum)
  for (let tau = 2; tau < half - 1; tau++) {
    if (d[tau] < threshold && d[tau] <= d[tau - 1] && d[tau] <= d[tau + 1]) {
      // Parabolic interpolation for sub-sample accuracy
      const denom   = 2 * d[tau] - d[tau - 1] - d[tau + 1];
      const refined = denom > 1e-6 ? tau + (d[tau + 1] - d[tau - 1]) / (2 * denom) : tau;
      return sampleRate / refined;
    }
  }

  return null;
}

// ─── Frequency → MIDI note index (0-11) ──────────────────────────────────────

function freqToNoteIndex(freq: number): number | null {
  // Vocal + instrument range: 60 Hz (B1) – 1200 Hz (~D6)
  if (freq < 60 || freq > 1250) return null;
  const midi = 12 * Math.log2(freq / 440.0) + 69;
  const idx  = Math.round(midi) % 12;
  return ((idx % 12) + 12) % 12;
}

// ─── Krumhansl-Schmuckler key finding ────────────────────────────────────────

function pearson(a: readonly number[], b: number[]): number {
  const n  = a.length;
  const mA = a.reduce((s, v) => s + v, 0) / n;
  const mB = b.reduce((s, v) => s + v, 0) / n;
  let num = 0, denA = 0, denB = 0;
  for (let i = 0; i < n; i++) {
    const da = a[i] - mA;
    const db = b[i] - mB;
    num  += da * db;
    denA += da * da;
    denB += db * db;
  }
  return (denA * denB) > 1e-10 ? num / Math.sqrt(denA * denB) : 0;
}

function findKey(histogram: Float32Array): { key: string; confidence: number } {
  let bestScore = -Infinity;
  let bestRoot  = 0;
  let bestMajor = true;

  const hist = Array.from(histogram);

  for (let root = 0; root < 12; root++) {
    const rotated = hist.map((_, i) => hist[(i + root) % 12]);
    const major   = pearson(KS_MAJOR, rotated);
    const minor   = pearson(KS_MINOR, rotated);

    if (major > bestScore) { bestScore = major; bestRoot = root; bestMajor = true; }
    if (minor > bestScore) { bestScore = minor; bestRoot = root; bestMajor = false; }
  }

  const useFlat  = FLAT_KEY_ROOTS.has(bestRoot);
  const noteName = useFlat ? FLAT_NAMES[bestRoot] : SHARP_NAMES[bestRoot];
  const key      = `${noteName} ${bestMajor ? 'Major' : 'Minor'}`;
  const confidence = Math.min(0.97, 0.88 + Math.max(0, bestScore) * 0.09);

  return { key, confidence };
}

// ─── Public entry point ───────────────────────────────────────────────────────

export type PitchAnalysisResult = Pick<MusicAnalysis, 'key' | 'confidence' | 'pitchDeviation'>;

// ─── WAV loader (shared with analysisApi) ─────────────────────────────────────

export interface WavData { samples: Float32Array; sampleRate: number; }

/**
 * Load a WAV file URI and return normalised mono PCM samples at ≤22050 Hz.
 * Returns null if the file is not a parseable WAV (e.g. AAC on Android).
 */
export async function loadWavSamples(uri: string): Promise<WavData | null> {
  try {
    const b64 = await FileSystem.readAsStringAsync(uri, {
      encoding: 'base64' as any,
    });
    const binaryStr = atob(b64);
    const bytes     = new Uint8Array(binaryStr.length);
    for (let i = 0; i < binaryStr.length; i++) bytes[i] = binaryStr.charCodeAt(i);

    const wav = parseWav(bytes);
    if (!wav) return null;

    let { samples, sampleRate } = wav;

    // Downsample 44100 → 22050 (halves memory, doubles analysis speed)
    if (sampleRate > 22050) {
      const ds = new Float32Array(Math.floor(samples.length / 2));
      for (let i = 0; i < ds.length; i++) ds[i] = (samples[i * 2] + (samples[i * 2 + 1] ?? 0)) / 2;
      samples    = ds;
      sampleRate = Math.round(sampleRate / 2);
    }

    return { samples, sampleRate };
  } catch {
    return null;
  }
}

/**
 * Detect key and pitch quality from WAV samples.
 * Combines YIN pitch detection with Krumhansl-Schmuckler key finding.
 */
export function analyzeKeyFromSamples(
  samples: Float32Array,
  sampleRate: number,
): PitchAnalysisResult | null {
  const WINDOW  = 2048;
  const HOP     = 1024;
  const MIN_RMS = 0.008;

  const histogram     = new Float32Array(12);
  const detectedFreqs: number[] = [];

  for (let start = 0; start + WINDOW <= samples.length; start += HOP) {
    // RMS voice activity gate
    let rms = 0;
    for (let i = 0; i < WINDOW; i++) rms += samples[start + i] ** 2;
    rms = Math.sqrt(rms / WINDOW);
    if (rms < MIN_RMS) continue;

    const win  = samples.slice(start, start + WINDOW);
    const freq = yinPitch(win, sampleRate);
    if (freq !== null) {
      const idx = freqToNoteIndex(freq);
      if (idx !== null) {
        histogram[idx] += rms;
        detectedFreqs.push(freq);
      }
    }
  }

  if (detectedFreqs.length < 5) return null;

  const { key, confidence } = findKey(histogram);

  // Median cents deviation from equal temperament → intonation quality
  const devs = detectedFreqs.map(f => {
    const midi = 12 * Math.log2(f / 440.0) + 69;
    return Math.round((midi - Math.round(midi)) * 100);
  });
  devs.sort((a, b) => a - b);
  const cents = devs[Math.floor(devs.length / 2)];

  const label: NonNullable<MusicAnalysis['pitchDeviation']>['label'] =
    Math.abs(cents) <= 12 ? 'in-tune'
    : cents < 0           ? 'slightly-flat'
    :                       'slightly-sharp';

  return { key, confidence, pitchDeviation: { cents, label } };
}

/**
 * Convenience wrapper: load WAV → analyse key.
 * Returns null for non-WAV files (Android AAC fallback).
 */
export async function analyzeWavFile(uri: string): Promise<PitchAnalysisResult | null> {
  const wav = await loadWavSamples(uri);
  if (!wav) return null;
  return analyzeKeyFromSamples(wav.samples, wav.sampleRate);
}

// ─── Chord transposition utilities ───────────────────────────────────────────

export function semitonesBetween(fromKey: string, toKey: string): number {
  const from = NOTE_TO_INDEX[fromKey.split(' ')[0]] ?? 0;
  const to   = NOTE_TO_INDEX[toKey.split(' ')[0]] ?? 0;
  return ((to - from) % 12 + 12) % 12;
}

export function useFlatNotation(targetKey: string): boolean {
  const root = NOTE_TO_INDEX[targetKey.split(' ')[0]] ?? 0;
  return FLAT_KEY_ROOTS.has(root);
}

/**
 * Transpose a single chord name by N semitones.
 * Handles: root notes, all quality suffixes, slash chords (Am/C → Bm/D).
 */
export function transposeChord(chord: string, semitones: number, useFlats: boolean): string {
  const match = chord.match(/^([A-G][#b]?)(.*)$/);
  if (!match) return chord;
  const [, root, quality] = match;
  const rootIdx = NOTE_TO_INDEX[root];
  if (rootIdx === undefined) return chord;
  const newIdx  = ((rootIdx + semitones) % 12 + 12) % 12;
  const newRoot = useFlats ? FLAT_NAMES[newIdx] : SHARP_NAMES[newIdx];

  // Slash chord bass note
  const slash = quality.match(/^(.*?)\/([A-G][#b]?)$/);
  if (slash) {
    const [, q, bass] = slash;
    const bassIdx = NOTE_TO_INDEX[bass];
    if (bassIdx !== undefined) {
      const nb = ((bassIdx + semitones) % 12 + 12) % 12;
      return `${newRoot}${q}/${useFlats ? FLAT_NAMES[nb] : SHARP_NAMES[nb]}`;
    }
  }
  return `${newRoot}${quality}`;
}
