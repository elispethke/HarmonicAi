import React, { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withSequence,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { colors } from '@/theme/colors';

interface BarProps {
  height: number;
  delay: number;
  color: string;
  width?: number;
}

function Bar({ height, delay, color, width = 3 }: BarProps) {
  const scaleY = useSharedValue(0.15);

  useEffect(() => {
    scaleY.value = withRepeat(
      withSequence(
        withTiming(1, {
          duration: 500 + delay * 80,
          easing: Easing.inOut(Easing.sin),
        }),
        withTiming(0.15, {
          duration: 500 + delay * 80,
          easing: Easing.inOut(Easing.sin),
        }),
      ),
      -1,
      false,
    );
  }, []);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scaleY: scaleY.value }],
  }));

  return (
    <Animated.View
      style={[
        animatedStyle,
        {
          width,
          height,
          borderRadius: width,
          backgroundColor: color,
        },
      ]}
    />
  );
}

interface SoundWaveProps {
  barCount?: number;
  maxHeight?: number;
  active?: boolean;
}

const BAR_HEIGHTS = [18, 28, 40, 52, 62, 52, 40, 28, 18];
const BAR_COLORS = [
  colors.primary,
  colors.primary,
  colors.primaryLight,
  colors.accent,
  colors.accent,
  colors.accent,
  colors.primaryLight,
  colors.primary,
  colors.primary,
];

export function SoundWave({ barCount = 9, maxHeight = 62 }: SoundWaveProps) {
  return (
    <View className="flex-row items-center gap-1.5">
      {BAR_HEIGHTS.slice(0, barCount).map((h, i) => (
        <Bar
          key={i}
          height={Math.min(h, maxHeight)}
          delay={i}
          color={BAR_COLORS[i % BAR_COLORS.length]}
          width={3}
        />
      ))}
    </View>
  );
}
