import { Audio } from 'expo-av';
import { Platform } from 'react-native';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface RecordingMeteringUpdate {
  metering: number;       // dB value, typically -160 to 0
  durationMs: number;
}

export interface RecordingResult {
  uri: string;
  durationMs: number;
  isWav: boolean; // true = real pitch analysis possible, false = mock fallback
}

export type RecorderStatusCallback = (update: RecordingMeteringUpdate) => void;

// ─── Recording options ────────────────────────────────────────────────────────
//
// iOS: WAV / LINEAR_PCM at 22 050 Hz mono.
//   → expo-av produces a standard RIFF/WAV file that our JS parser can decode.
//   → 22 050 Hz is sufficient for voice (Nyquist = 11 025 Hz, well above vocal range).
//   → A 10-second recording ≈ 430 KB — fast to decode in JS.
//
// Android: AAC/M4A (Android's LINEAR_PCM support is unreliable across devices).
//   → Falls back to mock analysis until a Supabase Edge Function is available.

const RECORDING_OPTIONS: Audio.RecordingOptions = {
  android: {
    extension: '.m4a',
    outputFormat: Audio.AndroidOutputFormat.MPEG_4,
    audioEncoder: Audio.AndroidAudioEncoder.AAC,
    sampleRate: 44100,
    numberOfChannels: 1,
    bitRate: 128000,
  },
  ios: {
    extension: '.wav',
    outputFormat: Audio.IOSOutputFormat.LINEARPCM,
    audioQuality: Audio.IOSAudioQuality.HIGH,
    sampleRate: 22050,
    numberOfChannels: 1,
    bitRate: 352800,          // 22050 * 16 bit * 1 channel
    linearPCMBitDepth: 16,
    linearPCMIsBigEndian: false,
    linearPCMIsFloat: false,
  },
  web: {
    mimeType: 'audio/webm',
    bitsPerSecond: 128000,
  },
};

const METERING_INTERVAL_MS = 80; // Update waveform ~12 fps — smooth but cheap

// ─── AudioRecorder class ──────────────────────────────────────────────────────
// Pure audio logic — no React, no UI dependencies.
// The hook (useAudioRecorder) is the only consumer.

export class AudioRecorder {
  private recording: Audio.Recording | null = null;
  private onStatusUpdate: RecorderStatusCallback | null = null;
  private startedAt: number | null = null;

  // ── Permissions ─────────────────────────────────────────────────────────────
  async requestPermissions(): Promise<boolean> {
    const { status } = await Audio.requestPermissionsAsync();
    return status === 'granted';
  }

  async hasPermissions(): Promise<boolean> {
    const { status } = await Audio.getPermissionsAsync();
    return status === 'granted';
  }

  // ── Session setup ────────────────────────────────────────────────────────────
  // Must be called before startRecording.
  async configureAudioSession(): Promise<void> {
    await Audio.setAudioModeAsync({
      allowsRecordingIOS: true,
      playsInSilentModeIOS: true,
      // Android: keep speaker off during recording
      staysActiveInBackground: false,
      shouldDuckAndroid: false,
    });
  }

  // ── Start ────────────────────────────────────────────────────────────────────
  async startRecording(onUpdate: RecorderStatusCallback): Promise<void> {
    if (this.recording) {
      await this.release();
    }

    this.onStatusUpdate = onUpdate;
    this.startedAt = Date.now();

    this.recording = new Audio.Recording();

    await this.recording.prepareToRecordAsync({
      ...RECORDING_OPTIONS,
      isMeteringEnabled: true,
    });

    this.recording.setOnRecordingStatusUpdate(this.handleStatusUpdate);
    this.recording.setProgressUpdateInterval(METERING_INTERVAL_MS);

    await this.recording.startAsync();
  }

  // ── Stop ─────────────────────────────────────────────────────────────────────
  async stopRecording(): Promise<RecordingResult | null> {
    if (!this.recording) return null;

    try {
      await this.recording.stopAndUnloadAsync();
      const uri = this.recording.getURI();
      const status = await this.recording.getStatusAsync();
      const durationMs = status.durationMillis ?? (Date.now() - (this.startedAt ?? Date.now()));

      this.recording = null;
      this.onStatusUpdate = null;

      if (!uri) return null;

      return { uri, durationMs, isWav: Platform.OS === 'ios' };
    } catch {
      this.recording = null;
      return null;
    }
  }

  // ── Release ───────────────────────────────────────────────────────────────────
  async release(): Promise<void> {
    if (!this.recording) return;
    try {
      await this.recording.stopAndUnloadAsync();
    } catch {
      // Already stopped — ignore
    } finally {
      this.recording = null;
      this.onStatusUpdate = null;
    }
  }

  // ── Internal ─────────────────────────────────────────────────────────────────
  private handleStatusUpdate = (status: Audio.RecordingStatus) => {
    if (!status.isRecording || !this.onStatusUpdate) return;

    this.onStatusUpdate({
      metering: status.metering ?? -160,
      durationMs: status.durationMillis ?? 0,
    });
  };
}
