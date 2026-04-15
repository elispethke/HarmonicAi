import React, { useEffect, useCallback } from 'react';
import { View, Pressable, Dimensions, ScrollView } from 'react-native';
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
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

import { useAudioRecorder } from './useAudioRecorder';
import { LogoMark, ChordChip, Card } from '@/components/ui';
import {
  Text,
  Title,
  Body,
  Caption,
  Label,
  Heading,
} from '@/components/ui/Typography';
import { Button } from '@/components/ui/Button';
import { darkColors } from '@/theme/colors';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAnalysisStore, useHistoryStore, useSubscriptionStore } from '@/store';
import { planHistoryLimit } from '@/features/subscription/types';

const { width: W } = Dimensions.get('window');
const RING_BASE = Math.min(W * 0.52, 220);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatDuration(ms: number): string {
  const totalSec = Math.floor(ms / 1000);
  const m = Math.floor(totalSec / 60).toString().padStart(2, '0');
  const s = (totalSec % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

// ─── AudioRings ───────────────────────────────────────────────────────────────

type RingStatus = 'idle' | 'recording' | 'processing' | 'result' | 'error';

interface AudioRingsProps {
  status: RingStatus;
  metering: number; // 0-1
  children: React.ReactNode;
}

function AudioRings({ status, metering, children }: AudioRingsProps) {
  const r1 = RING_BASE * 0.48;
  const r2 = RING_BASE * 0.36;
  const r3 = RING_BASE * 0.24;
  const CENTER = RING_BASE;

  const ring1Opacity = useSharedValue(0.15);
  const ring2Opacity = useSharedValue(0.2);
  const ring3Opacity = useSharedValue(0.3);
  const ring1Scale = useSharedValue(1);
  const ring2Scale = useSharedValue(1);
  const rotationAngle = useSharedValue(0);

  useEffect(() => {
    if (status === 'idle') {
      // Subtle breathing
      ring1Opacity.value = withRepeat(
        withSequence(
          withTiming(0.25, { duration: 2500, easing: Easing.inOut(Easing.sin) }),
          withTiming(0.08, { duration: 2500, easing: Easing.inOut(Easing.sin) }),
        ),
        -1, true,
      );
      ring2Opacity.value = withRepeat(
        withSequence(
          withTiming(0.18, { duration: 2000, easing: Easing.inOut(Easing.sin) }),
          withTiming(0.06, { duration: 2000, easing: Easing.inOut(Easing.sin) }),
        ),
        -1, true,
      );
    } else if (status === 'recording') {
      ring1Scale.value = withRepeat(
        withSequence(
          withTiming(1.08, { duration: 500, easing: Easing.out(Easing.quad) }),
          withTiming(1, { duration: 500, easing: Easing.in(Easing.quad) }),
        ),
        -1, true,
      );
    } else if (status === 'processing') {
      rotationAngle.value = withRepeat(
        withTiming(360, { duration: 1400, easing: Easing.linear }),
        -1, false,
      );
      ring1Opacity.value = withRepeat(
        withSequence(
          withTiming(0.6, { duration: 700 }),
          withTiming(0.2, { duration: 700 }),
        ),
        -1, true,
      );
    } else if (status === 'result') {
      ring1Opacity.value = withTiming(0.5, { duration: 600 });
      ring2Opacity.value = withTiming(0.35, { duration: 600 });
      ring3Opacity.value = withTiming(0.5, { duration: 600 });
    } else if (status === 'error') {
      ring1Opacity.value = withTiming(0.15);
    }
  }, [status]);

  // Metering-driven inner ring
  useEffect(() => {
    if (status === 'recording') {
      ring1Opacity.value = withTiming(0.1 + metering * 0.7, { duration: 80 });
      ring2Opacity.value = withTiming(0.08 + metering * 0.5, { duration: 100 });
    }
  }, [metering, status]);

  const ringColor =
    status === 'recording' ? darkColors.error
    : status === 'processing' ? darkColors.accent
    : status === 'result' ? darkColors.success
    : status === 'error' ? darkColors.error
    : darkColors.primary;

  const anim1 = useAnimatedProps(() => ({
    opacity: ring1Opacity.value,
  }));
  const anim2 = useAnimatedProps(() => ({
    opacity: ring2Opacity.value,
  }));
  const anim3 = useAnimatedProps(() => ({
    opacity: ring3Opacity.value,
  }));

  const svgStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotationAngle.value}deg` }],
  }));

  const scaleStyle = useAnimatedStyle(() => ({
    transform: [{ scale: ring1Scale.value }],
  }));

  return (
    <View style={{ width: RING_BASE * 2, height: RING_BASE * 2, alignItems: 'center', justifyContent: 'center' }}>
      {/* SVG rings */}
      <Animated.View
        style={[svgStyle, scaleStyle, { position: 'absolute', width: RING_BASE * 2, height: RING_BASE * 2 }]}
        pointerEvents="none"
      >
        <Svg width={RING_BASE * 2} height={RING_BASE * 2}>
          <AnimatedCircle
            cx={CENTER} cy={CENTER} r={r1}
            fill="none"
            stroke={ringColor}
            strokeWidth={1.5}
            animatedProps={anim1}
          />
          <AnimatedCircle
            cx={CENTER} cy={CENTER} r={r1 * 0.7}
            fill="none"
            stroke={ringColor}
            strokeWidth={1}
            animatedProps={anim2}
          />
          <AnimatedCircle
            cx={CENTER} cy={CENTER} r={r3}
            fill={`${ringColor}18`}
            stroke={ringColor}
            strokeWidth={1}
            animatedProps={anim3}
          />
        </Svg>
      </Animated.View>

      {/* Center content (mic button) */}
      {children}
    </View>
  );
}

// ─── MicButton ────────────────────────────────────────────────────────────────

interface MicButtonProps {
  status: RingStatus;
  onPress: () => void;
}

function MicButton({ status, onPress }: MicButtonProps) {
  const scale = useSharedValue(1);
  const rotation = useSharedValue(0);

  const SIZE = 76;

  const buttonColor =
    status === 'recording' ? darkColors.error
    : status === 'processing' ? darkColors.accent
    : status === 'result' ? darkColors.success
    : status === 'error' ? '#FF4D6A'
    : darkColors.primary;

  useEffect(() => {
    if (status === 'processing') {
      rotation.value = withRepeat(
        withTiming(360, { duration: 1200, easing: Easing.linear }),
        -1, false,
      );
    } else {
      rotation.value = 0;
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

  const spinStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value}deg` }],
  }));

  const iconName =
    status === 'recording' ? 'stop'
    : status === 'processing' ? 'reload'
    : status === 'result' ? 'refresh'
    : status === 'error' ? 'mic'
    : 'mic';

  return (
    <Pressable onPress={handlePress}>
      <Animated.View
        style={[
          buttonStyle,
          {
            width: SIZE,
            height: SIZE,
            borderRadius: SIZE / 2,
            backgroundColor: buttonColor,
            alignItems: 'center',
            justifyContent: 'center',
            shadowColor: buttonColor,
            shadowOffset: { width: 0, height: 0 },
            shadowOpacity: 0.7,
            shadowRadius: 20,
            elevation: 12,
          },
        ]}
      >
        <Animated.View style={status === 'processing' ? spinStyle : undefined}>
          <Ionicons name={iconName as any} size={30} color="#FFFFFF" />
        </Animated.View>
      </Animated.View>
    </Pressable>
  );
}

// ─── TuningMeter ─────────────────────────────────────────────────────────────

interface TuningMeterProps {
  cents: number;
  label: string;
}

function TuningMeter({ cents, label }: TuningMeterProps) {
  const BAR_W = 160;
  const normalized = Math.max(-1, Math.min(1, cents / 50)); // -1 to +1
  const markerPos = BAR_W / 2 + normalized * (BAR_W / 2 - 8);

  const isGood = Math.abs(cents) <= 8;
  const color = isGood ? darkColors.success : Math.abs(cents) <= 20 ? darkColors.warning : darkColors.error;
  const labelText =
    label === 'in-tune' ? '✓ In tune'
    : label === 'slightly-flat' ? '↓ Slightly flat'
    : label === 'slightly-sharp' ? '↑ Slightly sharp'
    : '⚠ Out of tune';

  return (
    <View style={{ gap: 6 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Caption muted>Intonation</Caption>
        <Caption style={{ color, fontWeight: '700' }}>{labelText}</Caption>
      </View>
      <View
        style={{
          height: 6,
          width: BAR_W,
          alignSelf: 'center',
          backgroundColor: `${darkColors.border}`,
          borderRadius: 3,
        }}
      >
        {/* Center tick */}
        <View
          style={{
            position: 'absolute',
            left: BAR_W / 2 - 1,
            top: -2,
            width: 2,
            height: 10,
            backgroundColor: darkColors.textMuted,
            borderRadius: 1,
          }}
        />
        {/* Marker */}
        <View
          style={{
            position: 'absolute',
            left: markerPos - 4,
            top: -3,
            width: 12,
            height: 12,
            borderRadius: 6,
            backgroundColor: color,
            shadowColor: color,
            shadowOffset: { width: 0, height: 0 },
            shadowOpacity: 0.6,
            shadowRadius: 4,
          }}
        />
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', width: BAR_W, alignSelf: 'center' }}>
        <Caption muted style={{ fontSize: 9 }}>Flat</Caption>
        <Caption muted style={{ fontSize: 9 }}>Sharp</Caption>
      </View>
    </View>
  );
}

// ─── ResultCard ───────────────────────────────────────────────────────────────

interface ResultCardProps {
  keyName: string;
  confidence: number;
  chords?: string[];
  pitchDeviation?: { cents: number; label: string };
  isPlaying: boolean;
  onViewFull: () => void;
  onPlayPress: () => void;
}

function ResultCard({
  keyName,
  confidence,
  chords,
  pitchDeviation,
  isPlaying,
  onViewFull,
  onPlayPress,
}: ResultCardProps) {
  const translateY = useSharedValue(40);
  const opacity = useSharedValue(0);

  useEffect(() => {
    translateY.value = withSpring(0, { damping: 18, stiffness: 120 });
    opacity.value = withTiming(1, { duration: 350 });
  }, []);

  const style = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
    opacity: opacity.value,
  }));

  const pct = Math.round(confidence * 100);

  return (
    <Animated.View style={style}>
      <Card variant="elevated" glow="primary" className="gap-5">
        {/* Key + confidence */}
        <View className="flex-row items-center justify-between">
          <View className="gap-0.5">
            <Caption muted>Detected Key</Caption>
            <Text
              style={{
                fontSize: 36,
                fontWeight: '800',
                color: darkColors.primary,
                letterSpacing: -1,
              }}
            >
              {keyName}
            </Text>
          </View>

          <View style={{ alignItems: 'flex-end', gap: 8 }}>
            {/* Confidence ring */}
            <View className="items-center gap-1">
              <View
                style={{
                  width: 52,
                  height: 52,
                  borderRadius: 26,
                  backgroundColor: `${darkColors.primary}22`,
                  borderWidth: 2,
                  borderColor: `${darkColors.primary}66`,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Text style={{ fontSize: 14, fontWeight: '700', color: darkColors.primary }}>
                  {pct}%
                </Text>
              </View>
              <Caption muted>match</Caption>
            </View>

            {/* Play button */}
            <Pressable
              onPress={onPlayPress}
              style={{
                width: 40,
                height: 40,
                borderRadius: 20,
                backgroundColor: isPlaying ? `${darkColors.accent}22` : `${darkColors.primary}18`,
                borderWidth: 1.5,
                borderColor: isPlaying ? darkColors.accent : `${darkColors.primary}55`,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Ionicons
                name={isPlaying ? 'stop' : 'play'}
                size={16}
                color={isPlaying ? darkColors.accent : darkColors.primary}
              />
            </Pressable>
          </View>
        </View>

        {/* Tuning meter */}
        {pitchDeviation && (
          <View style={{ borderTopWidth: 1, borderColor: `${darkColors.border}44`, paddingTop: 12 }}>
            <TuningMeter cents={pitchDeviation.cents} label={pitchDeviation.label} />
          </View>
        )}

        {/* Chord preview */}
        {chords && chords.length > 0 && (
          <View className="gap-2">
            <Caption muted>Chord progression</Caption>
            <View className="flex-row flex-wrap gap-2">
              {chords.slice(0, 4).map((chord, i) => (
                <ChordChip key={`${chord}-${i}`} chord={chord} role="tonic" size="sm" />
              ))}
            </View>
          </View>
        )}

        {/* CTA */}
        <Button
          variant="ghost"
          size="sm"
          onPress={onViewFull}
          rightIcon={<Ionicons name="arrow-forward" size={14} color={darkColors.primary} />}
        >
          View Full Analysis
        </Button>
      </Card>
    </Animated.View>
  );
}

// ─── VocalAnalysisScreen ─────────────────────────────────────────────────────

export function VocalAnalysisScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const { setCurrent } = useAnalysisStore();
  const { addAnalysis } = useHistoryStore();
  const plan = useSubscriptionStore((s) => s.plan);

  const [state, actions] = useAudioRecorder();
  const { status, meteringBuffer, durationMs, result, error, hasPermission, isPlaying } = state;

  const lastMetering = meteringBuffer[meteringBuffer.length - 1] ?? 0;

  const handleMicPress = useCallback(async () => {
    if (status === 'idle' || status === 'error') {
      await actions.start();
    } else if (status === 'recording') {
      await actions.stop();
    } else if (status === 'result') {
      actions.reset();
    }
  }, [status, actions]);

  const handleViewFull = useCallback(() => {
    if (result) {
      setCurrent(result);
      router.push('/result');
    }
  }, [result, setCurrent, router]);

  // Save to history when result arrives
  useEffect(() => {
    if (result && status === 'result') {
      const limit = planHistoryLimit(plan);
      if (limit !== 0) {
        addAnalysis(result, limit);
      }
    }
  }, [result, status]);

  const STATUS_LABELS = {
    idle:       'Tap the mic and start singing',
    recording:  'Listening… sing clearly',
    processing: 'Analyzing your voice…',
    result:     'Tap to record again',
    error:      error ?? 'Something went wrong',
  };

  if (hasPermission === false) {
    return (
      <View className="flex-1 bg-background-d">
        <LinearGradient
          colors={['#1C1250', '#170D42', '#0A0620']}
          style={{ position: 'absolute', inset: 0 }}
        />
        <View
          className="flex-1 items-center justify-center gap-6 px-8"
          style={{ paddingTop: insets.top }}
        >
          <Ionicons name="mic-off" size={56} color={darkColors.primary} />
          <View className="items-center gap-2">
            <Heading className="text-center text-text-primary-d">
              Microphone Required
            </Heading>
            <Body muted className="text-center text-text-muted-d">
              HarmoniqAI needs microphone access to detect your vocal key.
            </Body>
          </View>
          <Button variant="primary" size="lg" onPress={actions.requestPermission}>
            Grant Permission
          </Button>
        </View>
      </View>
    );
  }

  return (
    <View className="flex-1">
      <LinearGradient
        colors={['#1C1250', '#170D42', '#0F0830']}
        style={{ position: 'absolute', inset: 0 }}
        start={{ x: 0.3, y: 0 }}
        end={{ x: 0.7, y: 1 }}
      />

      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingTop: insets.top + 16,
          paddingBottom: insets.bottom + 24,
          paddingHorizontal: 20,
          flexGrow: 1,
        }}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Header ────────────────────────────────────────────────────────── */}
        <View className="items-center gap-3 mb-8">
          <LogoMark size={60} animate={status === 'idle'} glowIntensity="subtle" />
          <View className="items-center gap-1">
            <Text
              style={{
                fontSize: 22,
                fontWeight: '800',
                color: '#FFFFFF',
                letterSpacing: -0.5,
              }}
            >
              HarmoniqAI
            </Text>
            <Caption muted className="text-text-muted-d tracking-widest uppercase text-2xs">
              Vocal Analysis
            </Caption>
          </View>
        </View>

        {/* ── Audio visualizer + mic ─────────────────────────────────────── */}
        <View className="items-center mb-8">
          <AudioRings status={status} metering={lastMetering}>
            <MicButton status={status} onPress={handleMicPress} />
          </AudioRings>

          {/* Timer */}
          {(status === 'recording' || status === 'processing') && (
            <Text
              style={{
                marginTop: 16,
                fontSize: 14,
                fontWeight: '600',
                color: darkColors.textMuted,
                letterSpacing: 3,
                fontVariant: ['tabular-nums'],
              }}
            >
              {formatDuration(durationMs)}
            </Text>
          )}

          {/* Status */}
          <Caption
            className="mt-4 text-center"
            style={{
              color:
                status === 'error'
                  ? darkColors.error
                  : status === 'recording'
                  ? '#FFFFFF'
                  : darkColors.textMuted,
              fontSize: 14,
            }}
          >
            {STATUS_LABELS[status]}
          </Caption>
        </View>

        {/* ── Result card ───────────────────────────────────────────────── */}
        {status === 'result' && result && (
          <ResultCard
            keyName={result.key}
            confidence={result.confidence}
            chords={result.chords ? [...new Set(result.chords.slice(0, 4).map((c) => c.chord))] : undefined}
            pitchDeviation={result.pitchDeviation}
            isPlaying={isPlaying}
            onViewFull={handleViewFull}
            onPlayPress={isPlaying ? actions.stopPlayback : actions.playRecording}
          />
        )}
      </ScrollView>
    </View>
  );
}
