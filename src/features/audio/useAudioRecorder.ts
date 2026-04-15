import { useState, useEffect, useCallback, useRef } from 'react';
import { Audio } from 'expo-av';
import { AudioRecorder } from './AudioRecorder';
import { analyzeVoice } from '@/services/analysisApi';
import { MusicAnalysis } from '@/features/analysis/types';

// ─── Types ────────────────────────────────────────────────────────────────────

export type RecorderStatus = 'idle' | 'recording' | 'processing' | 'result' | 'error';

export interface AudioRecorderState {
  status: RecorderStatus;
  meteringBuffer: number[];    // normalized 0-1, rolling window
  durationMs: number;
  result: MusicAnalysis | null;
  error: string | null;
  hasPermission: boolean | null;
  audioUri: string | null;
  isPlaying: boolean;
}

export interface AudioRecorderActions {
  start: () => Promise<void>;
  stop: () => Promise<void>;
  reset: () => void;
  requestPermission: () => Promise<void>;
  playRecording: () => Promise<void>;
  stopPlayback: () => Promise<void>;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const BUFFER_SIZE = 40;
const MIN_DB = -60;
const MAX_DB = -10;

function normalizeDb(db: number): number {
  const clamped = Math.max(MIN_DB, Math.min(MAX_DB, db));
  return (clamped - MIN_DB) / (MAX_DB - MIN_DB);
}

function makeEmptyBuffer(): number[] {
  return Array(BUFFER_SIZE).fill(0.05);
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useAudioRecorder(): [AudioRecorderState, AudioRecorderActions] {
  const recorderRef = useRef<AudioRecorder>(new AudioRecorder());
  const soundRef = useRef<Audio.Sound | null>(null);

  const [state, setState] = useState<AudioRecorderState>({
    status: 'idle',
    meteringBuffer: makeEmptyBuffer(),
    durationMs: 0,
    result: null,
    error: null,
    hasPermission: null,
    audioUri: null,
    isPlaying: false,
  });

  useEffect(() => {
    recorderRef.current.hasPermissions().then((granted) => {
      setState((s) => ({ ...s, hasPermission: granted }));
    });
    return () => {
      recorderRef.current.release();
      soundRef.current?.unloadAsync().catch(() => null);
    };
  }, []);

  const requestPermission = useCallback(async () => {
    const granted = await recorderRef.current.requestPermissions();
    setState((s) => ({ ...s, hasPermission: granted }));
  }, []);

  const start = useCallback(async () => {
    if (state.status === 'recording') return;

    // Stop any playback before recording
    if (soundRef.current) {
      await soundRef.current.unloadAsync().catch(() => null);
      soundRef.current = null;
    }

    if (!state.hasPermission) {
      const granted = await recorderRef.current.requestPermissions();
      if (!granted) {
        setState((s) => ({
          ...s,
          status: 'error',
          error: 'Microphone permission denied.',
        }));
        return;
      }
      setState((s) => ({ ...s, hasPermission: true }));
    }

    try {
      await recorderRef.current.configureAudioSession();

      setState((s) => ({
        ...s,
        status: 'recording',
        meteringBuffer: makeEmptyBuffer(),
        durationMs: 0,
        result: null,
        error: null,
        audioUri: null,
        isPlaying: false,
      }));

      await recorderRef.current.startRecording(({ metering, durationMs }) => {
        const normalized = normalizeDb(metering);
        setState((s) => ({
          ...s,
          meteringBuffer: [...s.meteringBuffer.slice(1), normalized],
          durationMs,
        }));
      });
    } catch {
      setState((s) => ({
        ...s,
        status: 'error',
        error: 'Failed to start recording.',
      }));
    }
  }, [state.status, state.hasPermission]);

  const stop = useCallback(async () => {
    if (state.status !== 'recording') return;

    setState((s) => ({ ...s, status: 'processing' }));

    const recordingResult = await recorderRef.current.stopRecording();

    if (!recordingResult) {
      setState((s) => ({
        ...s,
        status: 'error',
        error: 'Recording failed. Please try again.',
      }));
      return;
    }

    try {
      const analysis = await analyzeVoice(recordingResult.uri, recordingResult.durationMs);
      setState((s) => ({
        ...s,
        status: 'result',
        result: { ...analysis, audioUri: recordingResult.uri },
        audioUri: recordingResult.uri,
      }));
    } catch {
      setState((s) => ({
        ...s,
        status: 'error',
        error: 'Analysis failed. Please try again.',
      }));
    }
  }, [state.status]);

  const reset = useCallback(() => {
    soundRef.current?.unloadAsync().catch(() => null);
    soundRef.current = null;
    setState((s) => ({
      ...s,
      status: 'idle',
      meteringBuffer: makeEmptyBuffer(),
      durationMs: 0,
      result: null,
      error: null,
      audioUri: null,
      isPlaying: false,
    }));
  }, []);

  const playRecording = useCallback(async () => {
    const uri = state.audioUri;
    if (!uri) return;

    try {
      // Configure for playback
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
        playsInSilentModeIOS: true,
        staysActiveInBackground: false,
        shouldDuckAndroid: true,
      });

      if (soundRef.current) {
        await soundRef.current.unloadAsync().catch(() => null);
        soundRef.current = null;
      }

      const { sound } = await Audio.Sound.createAsync(
        { uri },
        { shouldPlay: true },
        (status) => {
          if (!status.isLoaded) return;
          if (status.didJustFinish) {
            setState((s) => ({ ...s, isPlaying: false }));
            soundRef.current?.unloadAsync().catch(() => null);
            soundRef.current = null;
          }
        },
      );

      soundRef.current = sound;
      setState((s) => ({ ...s, isPlaying: true }));
    } catch {
      setState((s) => ({ ...s, isPlaying: false }));
    }
  }, [state.audioUri]);

  const stopPlayback = useCallback(async () => {
    if (soundRef.current) {
      await soundRef.current.stopAsync().catch(() => null);
      await soundRef.current.unloadAsync().catch(() => null);
      soundRef.current = null;
    }
    setState((s) => ({ ...s, isPlaying: false }));
  }, []);

  return [state, { start, stop, reset, requestPermission, playRecording, stopPlayback }];
}
