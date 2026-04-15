import React, { useEffect } from 'react';
import { View } from 'react-native';
import Svg, {
  Path,
  Ellipse,
  Defs,
  RadialGradient,
  Stop,
  LinearGradient,
  Circle,
  G,
} from 'react-native-svg';
import Animated, {
  useSharedValue,
  useAnimatedProps,
  withRepeat,
  withSequence,
  withTiming,
  Easing,
  interpolate,
} from 'react-native-reanimated';
import { colors } from '@/theme/colors';
import { shadows } from '@/theme/shadows';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const AnimatedEllipse = Animated.createAnimatedComponent(Ellipse);

function GlowPulse() {
  const scale = useSharedValue(0.9);
  const opacity = useSharedValue(0.3);

  useEffect(() => {
    scale.value = withRepeat(
      withSequence(
        withTiming(1.15, { duration: 1800, easing: Easing.inOut(Easing.sin) }),
        withTiming(0.9, { duration: 1800, easing: Easing.inOut(Easing.sin) }),
      ),
      -1,
      false,
    );
    opacity.value = withRepeat(
      withSequence(
        withTiming(0.55, { duration: 1800, easing: Easing.inOut(Easing.sin) }),
        withTiming(0.2, { duration: 1800, easing: Easing.inOut(Easing.sin) }),
      ),
      -1,
      false,
    );
  }, []);

  const animatedProps = useAnimatedProps(() => ({
    opacity: opacity.value,
    r: interpolate(scale.value, [0.9, 1.15], [68, 80]),
  }));

  return (
    <AnimatedCircle
      cx="100"
      cy="100"
      fill="url(#glowGrad)"
      animatedProps={animatedProps}
    />
  );
}

export function MouthVisual() {
  const openness = useSharedValue(0.85);

  useEffect(() => {
    openness.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 1200, easing: Easing.inOut(Easing.sin) }),
        withTiming(0.7, { duration: 1200, easing: Easing.inOut(Easing.sin) }),
      ),
      -1,
      false,
    );
  }, []);

  const innerAnimatedProps = useAnimatedProps(() => ({
    ry: interpolate(openness.value, [0.7, 1], [22, 30]),
  }));

  return (
    <View style={[shadows.glowPrimary, { alignSelf: 'center' }]}>
      <Svg width={200} height={200} viewBox="0 0 200 200">
        <Defs>
          {/* Outer glow */}
          <RadialGradient id="glowGrad" cx="50%" cy="50%" r="50%">
            <Stop offset="0%" stopColor={colors.primary} stopOpacity="0.35" />
            <Stop offset="100%" stopColor={colors.primary} stopOpacity="0" />
          </RadialGradient>

          {/* Lips gradient */}
          <LinearGradient id="lipsGrad" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor="#C06BD8" />
            <Stop offset="50%" stopColor="#9B4FC4" />
            <Stop offset="100%" stopColor="#7C3BA8" />
          </LinearGradient>

          {/* Inner mouth */}
          <RadialGradient id="innerGrad" cx="50%" cy="40%" r="55%">
            <Stop offset="0%" stopColor="#2A0A3E" />
            <Stop offset="60%" stopColor="#140520" />
            <Stop offset="100%" stopColor="#0A0212" />
          </RadialGradient>

          {/* Throat glow */}
          <RadialGradient id="throatGrad" cx="50%" cy="80%" r="50%">
            <Stop offset="0%" stopColor={colors.primary} stopOpacity="0.6" />
            <Stop offset="100%" stopColor={colors.primary} stopOpacity="0" />
          </RadialGradient>

          {/* Teeth gradient */}
          <LinearGradient id="teethGrad" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor="#FFFFFF" />
            <Stop offset="100%" stopColor="#D8D0E8" />
          </LinearGradient>

          {/* Accent glow */}
          <RadialGradient id="accentGlow" cx="50%" cy="50%" r="50%">
            <Stop offset="0%" stopColor={colors.accent} stopOpacity="0.2" />
            <Stop offset="100%" stopColor={colors.accent} stopOpacity="0" />
          </RadialGradient>
        </Defs>

        {/* Outer glow pulse */}
        <GlowPulse />

        {/* Accent ring glow */}
        <Circle cx="100" cy="100" r="72" fill="url(#accentGlow)" />

        {/* ── Mouth shape ── */}
        {/* Outer lips — upper */}
        <Path
          d="M 52 92 Q 76 78 100 76 Q 124 78 148 92 Q 130 88 100 87 Q 70 88 52 92 Z"
          fill="url(#lipsGrad)"
        />

        {/* Outer lips — lower */}
        <Path
          d="M 52 108 Q 76 128 100 130 Q 124 128 148 108 Q 130 116 100 117 Q 70 116 52 108 Z"
          fill="url(#lipsGrad)"
        />

        {/* Inner mouth cavity */}
        <Ellipse
          cx="100"
          cy="103"
          rx="46"
          ry="28"
          fill="url(#innerGrad)"
        />

        {/* Throat glow */}
        <Ellipse cx="100" cy="118" rx="22" ry="16" fill="url(#throatGrad)" />

        {/* Upper teeth */}
        <G>
          <Path
            d="M 58 95 Q 76 90 100 89 Q 124 90 142 95 L 140 100 Q 122 96 100 95 Q 78 96 60 100 Z"
            fill="url(#teethGrad)"
            opacity="0.92"
          />
        </G>

        {/* Lower teeth */}
        <Path
          d="M 62 108 Q 80 112 100 113 Q 120 112 138 108 L 136 105 Q 118 109 100 110 Q 82 109 64 105 Z"
          fill="url(#teethGrad)"
          opacity="0.85"
        />

        {/* Animated inner glow — breathing effect */}
        <AnimatedEllipse
          cx="100"
          cy="108"
          rx="28"
          fill={colors.primaryGlow}
          animatedProps={innerAnimatedProps}
        />

        {/* Lip highlight */}
        <Path
          d="M 80 83 Q 100 79 120 83"
          stroke="rgba(255,255,255,0.25)"
          strokeWidth="1.5"
          fill="none"
          strokeLinecap="round"
        />
      </Svg>
    </View>
  );
}
