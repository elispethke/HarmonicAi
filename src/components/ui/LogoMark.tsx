import React, { useEffect } from 'react';
import { Image, View } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withSequence,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { darkColors } from '@/theme/colors';

interface LogoMarkProps {
  size?: number;
  animate?: boolean;
  glowIntensity?: 'subtle' | 'normal' | 'strong';
}

export function LogoMark({
  size = 72,
  animate = true,
  glowIntensity = 'normal',
}: LogoMarkProps) {
  const glowOpacity = useSharedValue(0.5);
  const scale = useSharedValue(1);

  useEffect(() => {
    if (!animate) return;

    glowOpacity.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 1800, easing: Easing.inOut(Easing.sin) }),
        withTiming(0.4, { duration: 1800, easing: Easing.inOut(Easing.sin) }),
      ),
      -1,
      true,
    );

    scale.value = withRepeat(
      withSequence(
        withTiming(1.04, { duration: 2000, easing: Easing.inOut(Easing.sin) }),
        withTiming(1, { duration: 2000, easing: Easing.inOut(Easing.sin) }),
      ),
      -1,
      true,
    );
  }, [animate]);

  const glowRadius = {
    subtle: size * 0.6,
    normal: size * 0.85,
    strong: size * 1.1,
  }[glowIntensity];

  const glowStyle = useAnimatedStyle(() => ({
    opacity: glowOpacity.value,
  }));

  const logoStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <View style={{ width: size + glowRadius, height: size + glowRadius, alignItems: 'center', justifyContent: 'center' }}>
      {/* Outer glow ring */}
      <Animated.View
        pointerEvents="none"
        style={[
          glowStyle,
          {
            position: 'absolute',
            width: size + glowRadius,
            height: size + glowRadius,
            borderRadius: (size + glowRadius) / 2,
            backgroundColor: `${darkColors.primary}22`,
          },
        ]}
      />

      {/* Inner glow ring */}
      <Animated.View
        pointerEvents="none"
        style={[
          glowStyle,
          {
            position: 'absolute',
            width: size + glowRadius * 0.4,
            height: size + glowRadius * 0.4,
            borderRadius: (size + glowRadius * 0.4) / 2,
            backgroundColor: `${darkColors.primary}33`,
          },
        ]}
      />

      {/* Logo */}
      <Animated.View
        style={[
          logoStyle,
          {
            width: size,
            height: size,
            borderRadius: size * 0.22,
            overflow: 'hidden',
            // Match the logo image background
            backgroundColor: '#0D1B3E',
            shadowColor: darkColors.primary,
            shadowOffset: { width: 0, height: 0 },
            shadowOpacity: 0.7,
            shadowRadius: size * 0.25,
            elevation: 12,
          },
        ]}
      >
        <Image
          source={require('../../../assets/images/logo.png')}
          style={{ width: size, height: size }}
          resizeMode="cover"
        />
      </Animated.View>
    </View>
  );
}
