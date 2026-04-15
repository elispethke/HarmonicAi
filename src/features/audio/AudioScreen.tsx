import React, { useEffect, useCallback } from 'react';
import { View, Pressable, Dimensions } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  useAnimatedProps,
  withTiming,
  withRepeat,
  withSequence,
  withSpring,
  Easing,
  interpolate,
  interpolateColor,
  runOnJS,
} from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { LinearGradient } from 'expo-linear-gradient';

import { useAudioRecorder, RecorderStatus } from './useAudioRecorder';
import { Container } from '@/components/ui/Container';
import { Title, Body, Caption, Text, Label } from '@/components/ui/Typography';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { colors } from '@/theme/colors';
import { shadows } from '@/theme/shadows';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatDuration(ms: number): string {
  const totalSec = Math.floor(ms / 1000);
  const m = Math.floor(totalSec / 60)
    .toString()
    .padStart(2, '0');
  const s = (totalSec % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

// ─── LiveWaveform ─────────────────────────────────────────────────────────────
// Driven by meteringBuffer — updates via useEffect+withTiming per bar.

interface LiveWaveformProps {
  buffer: number[];
  active: boolean;
}

function LiveWaveform({ buffer, active }: LiveWaveformProps) {
  const BAR_COUNT = Math.min(buffer.length, 32);
  const BAR_MAX_H = 56;
  const BAR_W = 3;
  const GAP = (SCREEN_WIDTH - 64 - BAR_COUNT * BAR_W) / (BAR_COUNT - 1);

  const barHeights = buffer
    .slice(-BAR_COUNT)
    .map(() => useSharedValue(0.05));

  useEffect(() => {
    buffer.slice(-BAR_COUNT).forEach((v, i) => {
      barHeights[i].value = withTiming(active ? Math.max(0.05, v) : 0.05, {
        duration: 100,
        easing: Easing.out(Easing.quad),
      });
    });
  }, [buffer, active]);

  return (
    <View className="flex-row items-center" style={{ height: BAR_MAX_H }}>
      {barHeights.map((sv, i) => {
        const style = useAnimatedStyle(() => ({
          height: sv.value * BAR_MAX_H,
          opacity: interpolate(sv.value, [0.05, 1], [0.25, 1]),
          backgroundColor: interpolateColor(
            sv.value,
            [0, 0.4, 1],
            [colors.muted, colors.primary, colors.accent],
          ),
        }));

        return (
          <Animated.View
            key={i}
            style={[
              style,
              {
                width: BAR_W,
                marginRight: i < BAR_COUNT - 1 ? GAP : 0,
                borderRadius: BAR_W / 2,
              },
            ]}
          />
        );
      })}
    </View>
  );
}

// ─── MicButton ────────────────────────────────────────────────────────────────

const STATUS_COLORS: Record<RecorderStatus, string> = {
  idle: colors.primary,
  recording: colors.error,
  processing: colors.accent,
  result: colors.success,
  error: colors.error,
};

interface MicButtonProps {
  status: RecorderStatus;
  onPress: () => void;
}

function MicButton({ status, onPress }: MicButtonProps) {
  const scale = useSharedValue(1);
  const pulseScale = useSharedValue(1);
  const pulseOpacity = useSharedValue(0);
  const rotation = useSharedValue(0);

  useEffect(() => {
    if (status === 'recording') {
      // Pulse ring
      pulseScale.value = withRepeat(
        withSequence(
          withTiming(1.6, { duration: 900, easing: Easing.out(Easing.quad) }),
          withTiming(1, { duration: 0 }),
        ),
        -1,
        false,
      );
      pulseOpacity.value = withRepeat(
        withSequence(
          withTiming(0, { duration: 900, easing: Easing.out(Easing.quad) }),
          withTiming(0.5, { duration: 0 }),
        ),
        -1,
        false,
      );
    } else {
      pulseScale.value = withTiming(1, { duration: 200 });
      pulseOpacity.value = withTiming(0, { duration: 200 });
    }

    if (status === 'processing') {
      rotation.value = withRepeat(
        withTiming(360, { duration: 1200, easing: Easing.linear }),
        -1,
        false,
      );
    } else {
      rotation.value = withTiming(0, { duration: 400 });
    }
  }, [status]);

  const handlePress = useCallback(() => {
    scale.value = withSpring(0.88, { damping: 15, stiffness: 400 }, () => {
      scale.value = withSpring(1, { damping: 12, stiffness: 300 });
    });
    runOnJS(onPress)();
  }, [onPress]);

  const buttonStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const pulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulseScale.value }],
    opacity: pulseOpacity.value,
  }));

  const spinStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value}deg` }],
  }));

  const color = STATUS_COLORS[status];
  const SIZE = 88;

  const iconMap: Record<RecorderStatus, string> = {
    idle: 'microphone',
    recording: 'stop',
    processing: 'circle-o-notch',
    result: 'refresh',
    error: 'microphone',
  };

  return (
    <Pressable onPress={handlePress}>
      {/* Pulse ring */}
      <Animated.View
        style={[
          pulseStyle,
          {
            position: 'absolute',
            width: SIZE,
            height: SIZE,
            borderRadius: SIZE / 2,
            backgroundColor: color,
            alignSelf: 'center',
            top: 0,
          },
        ]}
        pointerEvents="none"
      />

      {/* Button body */}
      <Animated.View
        style={[
          buttonStyle,
          {
            width: SIZE,
            height: SIZE,
            borderRadius: SIZE / 2,
            backgroundColor: color,
            alignItems: 'center',
            justifyContent: 'center',
            shadowColor: color,
            shadowRadius: 24,
            shadowOpacity: 0.6,
            shadowOffset: { width: 0, height: 0 },
            elevation: 12,
          },
        ]}
      >
        <Animated.View
          style={status === 'processing' ? spinStyle : undefined}
        >
          <FontAwesome
            name={iconMap[status] as any}
            size={32}
            color="#FFFFFF"
          />
        </Animated.View>
      </Animated.View>
    </Pressable>
  );
}

// ─── ResultCard ───────────────────────────────────────────────────────────────

interface ResultCardProps {
  keyName: string;
  confidence: number;
  alternates: string[];
  durationMs: number;
}

function ResultCard({ keyName, confidence, alternates, durationMs }: ResultCardProps) {
  const scale = useSharedValue(0.85);
  const opacity = useSharedValue(0);

  useEffect(() => {
    scale.value = withSpring(1, { damping: 14, stiffness: 180 });
    opacity.value = withTiming(1, { duration: 400 });
  }, []);

  const style = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  const confidencePct = Math.round(confidence * 100);

  return (
    <Animated.View style={style}>
      <Card variant="elevated" glow="primary" className="gap-4">
        {/* Key */}
        <View className="items-center gap-1">
          <Caption muted>Detected Key</Caption>
          <Text className="text-5xl font-bold text-primary tracking-tight">
            {keyName}
          </Text>
          <View className="flex-row items-center gap-2">
            <View
              className="h-1.5 rounded-full bg-primary-glow overflow-hidden"
              style={{ width: 120 }}
            >
              <Animated.View
                style={{
                  height: '100%',
                  width: `${confidencePct}%`,
                  backgroundColor: colors.primary,
                  borderRadius: 999,
                }}
              />
            </View>
            <Caption primary>{confidencePct}% match</Caption>
          </View>
        </View>

        {/* Alternates */}
        {alternates.length > 0 && (
          <View className="gap-1.5">
            <Caption muted>Also possible</Caption>
            <View className="flex-row gap-2">
              {alternates.map((alt) => (
                <View
                  key={alt}
                  className="bg-surface border border-border px-3 py-1 rounded-full"
                >
                  <Caption className="text-text-secondary">{alt}</Caption>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Duration */}
        <View className="flex-row justify-between items-center pt-1 border-t border-border">
          <Caption muted>Recording length</Caption>
          <Caption className="text-text-secondary font-medium">
            {formatDuration(durationMs)}
          </Caption>
        </View>
      </Card>
    </Animated.View>
  );
}

// ─── Status label ─────────────────────────────────────────────────────────────

const STATUS_LABELS: Record<RecorderStatus, string> = {
  idle: 'Tap to start singing',
  recording: 'Listening…',
  processing: 'Analyzing your voice…',
  result: 'Tap to record again',
  error: 'Something went wrong',
};

// ─── AudioScreen ──────────────────────────────────────────────────────────────

export function AudioScreen() {
  const [state, actions] = useAudioRecorder();
  const { status, meteringBuffer, durationMs, result, error, hasPermission } = state;

  const handleMicPress = useCallback(async () => {
    if (status === 'idle' || status === 'error') {
      await actions.start();
    } else if (status === 'recording') {
      await actions.stop();
    } else if (status === 'result') {
      actions.reset();
    }
  }, [status, actions]);

  const isActive = status === 'recording';

  // Permission gate
  if (hasPermission === false) {
    return (
      <Container variant="screen" safe px>
        <View className="flex-1 items-center justify-center gap-6">
          <FontAwesome name="microphone-slash" size={48} color={colors.muted} />
          <View className="items-center gap-2">
            <Title className="text-center">Microphone Access Required</Title>
            <Body muted className="text-center">
              HarmoniqAI needs your microphone to detect your vocal key.
            </Body>
          </View>
          <Button variant="primary" size="lg" onPress={actions.requestPermission}>
            Grant Permission
          </Button>
        </View>
      </Container>
    );
  }

  return (
    <View className="flex-1 bg-background">
      <LinearGradient
        colors={['#0F0A1E', '#07070D', '#07070D']}
        style={{ position: 'absolute', inset: 0 }}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
      />

      <Container variant="screen" safe px>
        {/* ── Header ── */}
        <View className="pt-4 pb-2">
          <Title>Vocal Key</Title>
          <Caption muted>Sing clearly for best results</Caption>
        </View>

        {/* ── Live waveform ── */}
        <View className="flex-1 items-center justify-center gap-10">
          <View className="w-full items-center gap-6">
            {/* Waveform */}
            <View className="w-full">
              <LiveWaveform buffer={meteringBuffer} active={isActive} />
            </View>

            {/* Duration timer (recording only) */}
            {(status === 'recording' || status === 'processing') && (
              <Label className="text-text-muted font-mono tracking-widest">
                {formatDuration(durationMs)}
              </Label>
            )}
          </View>

          {/* ── Mic button ── */}
          <MicButton status={status} onPress={handleMicPress} />

          {/* ── Status label ── */}
          <Caption
            className={
              status === 'error' ? 'text-error' : 'text-text-muted'
            }
          >
            {error ?? STATUS_LABELS[status]}
          </Caption>
        </View>

        {/* ── Result card ── */}
        {status === 'result' && result && (
          <View className="pb-8">
            <ResultCard
              keyName={result.key}
              confidence={result.confidence}
              alternates={result.alternates ?? []}
              durationMs={result.durationMs ?? 0}
            />
          </View>
        )}
      </Container>
    </View>
  );
}
