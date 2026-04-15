import React, { useEffect } from 'react';
import { View, Text, Dimensions } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  withDelay,
  Easing,
  interpolate,
} from 'react-native-reanimated';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const NOTES = ['♪', '♫', '♩', '♬', '♭', '♮'];

const PARTICLES: Array<{
  note: string;
  x: number;
  delay: number;
  duration: number;
  size: number;
  drift: number;
}> = [
  { note: '♪', x: 0.15, delay: 0, duration: 3200, size: 16, drift: 12 },
  { note: '♫', x: 0.3, delay: 600, duration: 3800, size: 12, drift: -10 },
  { note: '♩', x: 0.55, delay: 200, duration: 2900, size: 18, drift: 8 },
  { note: '♬', x: 0.72, delay: 900, duration: 3500, size: 14, drift: -14 },
  { note: '♭', x: 0.85, delay: 400, duration: 4000, size: 11, drift: 10 },
  { note: '♪', x: 0.42, delay: 1200, duration: 3100, size: 13, drift: -8 },
  { note: '♮', x: 0.62, delay: 700, duration: 3700, size: 10, drift: 6 },
];

interface ParticleProps {
  note: string;
  x: number;
  delay: number;
  duration: number;
  size: number;
  drift: number;
  containerHeight: number;
}

function Particle({
  note,
  x,
  delay,
  duration,
  size,
  drift,
  containerHeight,
}: ParticleProps) {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withDelay(
      delay,
      withRepeat(
        withTiming(1, { duration, easing: Easing.linear }),
        -1,
        false,
      ),
    );
  }, []);

  const animatedStyle = useAnimatedStyle(() => {
    const p = progress.value;
    const translateY = interpolate(p, [0, 1], [containerHeight * 0.6, -80]);
    const translateX = interpolate(
      p,
      [0, 0.3, 0.6, 1],
      [0, drift, drift * 0.4, drift * 1.2],
    );
    const opacity = interpolate(
      p,
      [0, 0.15, 0.75, 1],
      [0, 0.7, 0.5, 0],
    );
    const scale = interpolate(p, [0, 0.5, 1], [0.6, 1.1, 0.8]);

    return {
      transform: [{ translateY }, { translateX }, { scale }],
      opacity,
    };
  });

  return (
    <Animated.View
      style={[
        animatedStyle,
        {
          position: 'absolute',
          left: x * SCREEN_WIDTH - size / 2,
          bottom: 0,
        },
      ]}
    >
      <Text style={{ fontSize: size, color: '#7C6FFB', opacity: 0.85 }}>
        {note}
      </Text>
    </Animated.View>
  );
}

interface FloatingParticlesProps {
  height?: number;
}

export function FloatingParticles({ height = 400 }: FloatingParticlesProps) {
  return (
    <View style={{ height, width: SCREEN_WIDTH, position: 'absolute' }} pointerEvents="none">
      {PARTICLES.map((p, i) => (
        <Particle key={i} {...p} containerHeight={height} />
      ))}
    </View>
  );
}
