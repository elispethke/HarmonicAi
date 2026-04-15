import React, { useEffect, useRef, useState, useCallback } from 'react';
import { View, Pressable, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue, useAnimatedStyle, withTiming, withSequence, Easing,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { darkColors } from '@/theme/colors';
import { Text, Caption } from './Typography';

interface MetronomeProps {
  bpm?: number;
  onClose?: () => void;
}

const MIN_BPM = 40;
const MAX_BPM = 240;
const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

export function Metronome({ bpm: initialBpm = 120, onClose }: MetronomeProps) {
  const [bpm, setBpm] = useState(clamp(initialBpm, MIN_BPM, MAX_BPM));
  const [running, setRunning] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const beatScale = useSharedValue(1);
  const beatOpacity = useSharedValue(0.5);

  const tick = useCallback(() => {
    beatScale.value = withSequence(
      withTiming(1.35, { duration: 60, easing: Easing.out(Easing.cubic) }),
      withTiming(1, { duration: 120, easing: Easing.out(Easing.cubic) }),
    );
    beatOpacity.value = withSequence(
      withTiming(1, { duration: 60 }),
      withTiming(0.5, { duration: 200 }),
    );
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  }, []);

  useEffect(() => {
    if (!running) {
      if (intervalRef.current) clearInterval(intervalRef.current);
      return;
    }
    const ms = Math.round(60_000 / bpm);
    tick(); // first beat immediately
    intervalRef.current = setInterval(tick, ms);
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [running, bpm]);

  const beatStyle = useAnimatedStyle(() => ({
    transform: [{ scale: beatScale.value }],
    opacity: beatOpacity.value,
  }));

  const adjust = (delta: number) => setBpm((v) => clamp(v + delta, MIN_BPM, MAX_BPM));

  return (
    <View style={styles.container}>
      {/* BPM display */}
      <View style={styles.bpmRow}>
        <Pressable onPress={() => adjust(-5)} style={styles.adjustBtn} hitSlop={8}>
          <Text style={styles.adjustText}>−5</Text>
        </Pressable>
        <Pressable onPress={() => adjust(-1)} style={styles.adjustBtn} hitSlop={8}>
          <Text style={styles.adjustText}>−1</Text>
        </Pressable>

        <View style={styles.bpmDisplay}>
          <Text style={styles.bpmValue}>{bpm}</Text>
          <Caption style={styles.bpmLabel}>BPM</Caption>
        </View>

        <Pressable onPress={() => adjust(1)} style={styles.adjustBtn} hitSlop={8}>
          <Text style={styles.adjustText}>+1</Text>
        </Pressable>
        <Pressable onPress={() => adjust(5)} style={styles.adjustBtn} hitSlop={8}>
          <Text style={styles.adjustText}>+5</Text>
        </Pressable>
      </View>

      {/* Beat indicator */}
      <View style={styles.beatWrap}>
        <Animated.View style={[styles.beat, beatStyle,
          running ? { backgroundColor: darkColors.primary } : { backgroundColor: darkColors.border }
        ]} />
      </View>

      {/* Start / Stop */}
      <Pressable
        onPress={() => setRunning((v) => !v)}
        style={[styles.playBtn, running && styles.playBtnActive]}
      >
        <Text style={[styles.playText, running && { color: '#fff' }]}>
          {running ? '⏸  Parar' : '▶  Iniciar'}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: 'rgba(33,24,96,0.95)',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: darkColors.border,
    padding: 24,
    gap: 20,
  },
  bpmRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  adjustBtn: {
    width: 40, height: 40, borderRadius: 10,
    backgroundColor: `${darkColors.primary}18`, borderWidth: 1, borderColor: darkColors.border,
    alignItems: 'center', justifyContent: 'center',
  },
  adjustText: { fontSize: 13, fontWeight: '700', color: darkColors.primaryLight },
  bpmDisplay: { alignItems: 'center', minWidth: 80 },
  bpmValue: { fontSize: 42, fontWeight: '800', color: '#fff', letterSpacing: -1 },
  bpmLabel: { fontSize: 11, color: darkColors.textMuted, letterSpacing: 2, marginTop: -4 },
  beatWrap: { alignItems: 'center', height: 32, justifyContent: 'center' },
  beat: { width: 32, height: 32, borderRadius: 16 },
  playBtn: {
    height: 50, borderRadius: 14, borderWidth: 1.5,
    borderColor: darkColors.primary, alignItems: 'center', justifyContent: 'center',
  },
  playBtnActive: { backgroundColor: darkColors.primary, borderColor: darkColors.primary },
  playText: { fontSize: 16, fontWeight: '700', color: darkColors.primary },
});
