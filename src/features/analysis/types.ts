// ─── Analysis source ──────────────────────────────────────────────────────────

export type AnalysisSource = 'voice' | 'link';

// ─── Chord & structure ────────────────────────────────────────────────────────

export interface ChordEntry {
  chord: string;    // e.g. "Am", "G", "F/C"
  time: number;     // seconds from start
  duration: number; // seconds
}

export type SectionName =
  | 'Intro'
  | 'Verse'
  | 'Pre-Chorus'
  | 'Chorus'
  | 'Bridge'
  | 'Solo'
  | 'Interlude'
  | 'Outro';

export interface MusicSection {
  name: SectionName | string;
  startTime: number;
  endTime: number;
  chords: string[];  // unique chord names in this section
}

// ─── Full analysis result ──────────────────────────────────────────────────────

export interface MusicAnalysis {
  id: string;
  source: AnalysisSource;
  sourceUrl?: string;    // YouTube URL if link analysis
  title?: string;        // Song title (from link) or undefined (voice)
  artist?: string;       // Artist name

  createdAt: number;     // Unix timestamp ms

  // Core musical data
  key: string;           // e.g. "G Major", "A Minor"
  bpm?: number;
  confidence: number;    // 0-1
  alternates?: string[]; // Other possible keys

  // Harmonic content (Pro+)
  chords?: ChordEntry[];
  sections?: MusicSection[];
  fullCifra?: string;    // Plain text chord sheet

  // Premium features
  tablature?: string;
  notation?: string;     // Musical notation data

  // Pitch quality (voice only)
  pitchDeviation?: {
    cents: number;  // -50 to +50, negative = flat, positive = sharp
    label: 'in-tune' | 'slightly-flat' | 'slightly-sharp' | 'out-of-tune';
  };

  // Metadata
  durationMs?: number;
  audioUri?: string;     // Local recording URI (voice only)
}

// ─── Analysis state ────────────────────────────────────────────────────────────

export type LinkAnalysisStep =
  | 'idle'
  | 'validating'
  | 'fetching'
  | 'extracting'
  | 'analyzing'
  | 'generating'
  | 'done'
  | 'error';

export interface LinkAnalysisProgress {
  step: LinkAnalysisStep;
  message: string;
}

// ─── Key utilities ─────────────────────────────────────────────────────────────

export const KEY_CHORDS: Record<string, string[]> = {
  // ── Major keys ──────────────────────────────────────────────────────────────
  'C Major':  ['C',  'Dm',  'Em',   'F',  'G',  'Am',  'Bdim'],
  'Db Major': ['Db', 'Ebm', 'Fm',   'Gb', 'Ab', 'Bbm', 'Cdim'],
  'D Major':  ['D',  'Em',  'F#m',  'G',  'A',  'Bm',  'C#dim'],
  'Eb Major': ['Eb', 'Fm',  'Gm',   'Ab', 'Bb', 'Cm',  'Ddim'],
  'E Major':  ['E',  'F#m', 'G#m',  'A',  'B',  'C#m', 'D#dim'],
  'F Major':  ['F',  'Gm',  'Am',   'Bb', 'C',  'Dm',  'Edim'],
  'F# Major': ['F#', 'G#m', 'A#m',  'B',  'C#', 'D#m', 'E#dim'],
  'G Major':  ['G',  'Am',  'Bm',   'C',  'D',  'Em',  'F#dim'],
  'Ab Major': ['Ab', 'Bbm', 'Cm',   'Db', 'Eb', 'Fm',  'Gdim'],
  'A Major':  ['A',  'Bm',  'C#m',  'D',  'E',  'F#m', 'G#dim'],
  'Bb Major': ['Bb', 'Cm',  'Dm',   'Eb', 'F',  'Gm',  'Adim'],
  'B Major':  ['B',  'C#m', 'D#m',  'E',  'F#', 'G#m', 'A#dim'],
  // ── Minor keys ──────────────────────────────────────────────────────────────
  'C Minor':  ['Cm',  'Ddim', 'Eb', 'Fm',  'Gm',  'Ab', 'Bb'],
  'C# Minor': ['C#m', 'D#dim','E',  'F#m', 'G#m', 'A',  'B'],
  'D Minor':  ['Dm',  'Edim', 'F',  'Gm',  'Am',  'Bb', 'C'],
  'Eb Minor': ['Ebm', 'Fdim', 'Gb', 'Abm', 'Bbm', 'B',  'Db'],
  'E Minor':  ['Em',  'F#dim','G',  'Am',  'Bm',  'C',  'D'],
  'F Minor':  ['Fm',  'Gdim', 'Ab', 'Bbm', 'Cm',  'Db', 'Eb'],
  'F# Minor': ['F#m', 'G#dim','A',  'Bm',  'C#m', 'D',  'E'],
  'G Minor':  ['Gm',  'Adim', 'Bb', 'Cm',  'Dm',  'Eb', 'F'],
  'Ab Minor': ['Abm', 'Bbdim','B',  'C#m', 'Ebm', 'E',  'Gb'],
  'A Minor':  ['Am',  'Bdim', 'C',  'Dm',  'Em',  'F',  'G'],
  'Bb Minor': ['Bbm', 'Cdim', 'Db', 'Ebm', 'Fm',  'Gb', 'Ab'],
  'B Minor':  ['Bm',  'C#dim','D',  'Em',  'F#m', 'G',  'A'],
};

// All 24 keys ordered by circle of fifths (major then minor)
export const ALL_KEYS: string[] = [
  'C Major',  'G Major',  'D Major',  'A Major',  'E Major',  'B Major',
  'F# Major', 'Db Major', 'Ab Major', 'Eb Major', 'Bb Major', 'F Major',
  'A Minor',  'E Minor',  'B Minor',  'F# Minor', 'C# Minor', 'Ab Minor',
  'Eb Minor', 'Bb Minor', 'F Minor',  'C Minor',  'G Minor',  'D Minor',
];

/** Returns a I-V-vi-IV progression for a given key */
export function getMainProgression(key: string): string[] {
  const chords = KEY_CHORDS[key] ?? KEY_CHORDS['G Major'];
  const isMinor = key.includes('Minor');
  if (isMinor) {
    // i - VII - VI - VII
    return [chords[0], chords[6], chords[5], chords[6]];
  }
  // I - V - vi - IV
  return [chords[0], chords[4], chords[5], chords[3]];
}
