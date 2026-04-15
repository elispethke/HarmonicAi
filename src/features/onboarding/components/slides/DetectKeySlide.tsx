import React, { useEffect } from 'react';
import { View, Dimensions, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withDelay,
  withRepeat,
  withSequence,
  Easing,
} from 'react-native-reanimated';
import Svg, {
  Circle,
  Text as SvgText,
  Defs,
  RadialGradient,
  Stop,
} from 'react-native-svg';
import { Display, Body, Text } from '@/components/ui/Typography';
import { colors } from '@/theme/colors';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

const KEYS = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];
const RADIUS = 90;
const CENTER = 110;

function KeyDial({ active }: { active?: boolean }) {
  const rotation = useSharedValue(0);
  const glowOpacity = useSharedValue(0.4);

  useEffect(() => {
    if (!active) return;
    rotation.value = withDelay(
      400,
      withSequence(
        withTiming(420, { duration: 1800, easing: Easing.out(Easing.cubic) }),
        withTiming(270, { duration: 600, easing: Easing.inOut(Easing.cubic) }),
      ),
    );
    glowOpacity.value = withDelay(
      2800,
      withRepeat(
        withSequence(
          withTiming(1, { duration: 600, easing: Easing.inOut(Easing.sin) }),
          withTiming(0.4, { duration: 600, easing: Easing.inOut(Easing.sin) }),
        ),
        -1,
        false,
      ),
    );
  }, [active]);

  const dialStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value}deg` }],
  }));

  const glowStyle = useAnimatedStyle(() => ({ opacity: glowOpacity.value }));

  return (
    <View style={{ width: 220, height: 220, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View
        style={[glowStyle, {
          position: 'absolute', width: 220, height: 220, borderRadius: 110,
          backgroundColor: `${colors.primary}20`,
        }]}
        pointerEvents="none"
      />
      <Animated.View style={dialStyle}>
        <Svg width={220} height={220} viewBox="0 0 220 220">
          <Defs>
            <RadialGradient id="dialGrad" cx="50%" cy="50%" r="50%">
              <Stop offset="0%" stopColor={colors.surface} />
              <Stop offset="100%" stopColor={colors.background} />
            </RadialGradient>
          </Defs>
          <Circle cx={CENTER} cy={CENTER} r={RADIUS + 14} fill="url(#dialGrad)" />
          <Circle cx={CENTER} cy={CENTER} r={RADIUS + 14} fill="none" stroke={colors.border} strokeWidth="1" />
          {KEYS.map((key, i) => {
            const angle = (i / KEYS.length) * 2 * Math.PI - Math.PI / 2;
            const x = CENTER + RADIUS * Math.cos(angle);
            const y = CENTER + RADIUS * Math.sin(angle) + 4;
            const isA = key === 'A';
            return (
              <SvgText
                key={key}
                x={x} y={y}
                textAnchor="middle"
                fontSize={isA ? 13 : 10}
                fontWeight={isA ? '700' : '400'}
                fill={isA ? colors.primary : colors.textMuted}
              >
                {key}
              </SvgText>
            );
          })}
          <Circle cx={CENTER} cy={CENTER} r={6} fill={colors.primary} />
        </Svg>
      </Animated.View>
      <View style={{ position: 'absolute', top: 8, width: 2, height: 22, backgroundColor: colors.accent, borderRadius: 1, alignSelf: 'center' }} />
      <View style={{ position: 'absolute', alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ fontSize: 36, fontWeight: '800', color: colors.primary }}>A</Text>
        <Text style={{ fontSize: 11, color: colors.textMuted, letterSpacing: 2 }}>MAJOR</Text>
      </View>
    </View>
  );
}

interface DetectKeySlideProps {
  active?: boolean;
}

export function DetectKeySlide({ active }: DetectKeySlideProps) {
  const opacity = useSharedValue(0);
  const translateY = useSharedValue(20);

  useEffect(() => {
    if (active) {
      opacity.value = withTiming(1, { duration: 400 });
      translateY.value = withTiming(0, { duration: 400, easing: Easing.out(Easing.cubic) });
    } else {
      opacity.value = withTiming(0, { duration: 250 });
      translateY.value = withTiming(20, { duration: 250 });
    }
  }, [active]);

  const style = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }],
  }));

  return (
    <View style={styles.slide}>
      <Animated.View style={[style, styles.inner]}>
        <KeyDial active={active} />
        <View style={styles.textBlock}>
          <Display style={{ color: '#FFFFFF', textAlign: 'center', fontSize: 30, fontWeight: '800' }} primary>
            Detect Your Key{'\n'}Instantly
          </Display>
          <Body style={{ color: 'rgba(180,170,220,0.65)', textAlign: 'center', lineHeight: 22 }}>
            Sing any melody and HarmoniqAI identifies your vocal key in real time.
          </Body>
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  slide: {
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    paddingBottom: 120,
  },
  inner: {
    alignItems: 'center',
    gap: 40,
    width: '100%',
  },
  textBlock: {
    alignItems: 'center',
    gap: 12,
  },
});
