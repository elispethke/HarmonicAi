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
import Svg, { Line, Path, Circle, Defs, LinearGradient, Stop } from 'react-native-svg';
import { Display, Body, Caption } from '@/components/ui/Typography';
import { colors } from '@/theme/colors';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

function StaffVisual({ active }: { active?: boolean }) {
  const noteOpacity = useSharedValue(0);
  const arrowX = useSharedValue(-6);
  const arrowOpacity = useSharedValue(0);

  useEffect(() => {
    if (!active) return;
    noteOpacity.value = withDelay(300, withTiming(1, { duration: 600 }));
    arrowX.value = withDelay(
      900,
      withRepeat(
        withSequence(
          withTiming(0, { duration: 500, easing: Easing.out(Easing.cubic) }),
          withTiming(-6, { duration: 300 }),
          withTiming(0, { duration: 300 }),
        ),
        -1, false,
      ),
    );
    arrowOpacity.value = withDelay(900, withTiming(1, { duration: 400 }));
  }, [active]);

  const LINE_SPACING = 10;
  const LINES = 5;
  const W = 200;
  const START_X = 16;
  const START_Y = 20;

  return (
    <View style={{
      backgroundColor: colors.surface, borderRadius: 16,
      borderWidth: 1, borderColor: colors.border, padding: 20,
      shadowColor: colors.accent, shadowRadius: 20, shadowOpacity: 0.25, elevation: 8,
    }}>
      <Svg width={W} height={80} viewBox={`0 0 ${W} 80`}>
        <Defs>
          <LinearGradient id="exportGrad" x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0%" stopColor={colors.primary} />
            <Stop offset="100%" stopColor={colors.accent} />
          </LinearGradient>
        </Defs>
        {Array.from({ length: LINES }).map((_, i) => (
          <Line key={i} x1={START_X} y1={START_Y + i * LINE_SPACING} x2={W - 16} y2={START_Y + i * LINE_SPACING} stroke={colors.border} strokeWidth="1" />
        ))}
        <Path d="M 28 58 Q 26 48 30 38 Q 34 28 30 22 Q 26 16 28 12 Q 30 8 34 10 Q 38 12 36 20 Q 34 30 28 58 Z" fill={colors.textMuted} opacity="0.6" />
        <Circle cx={72} cy={START_Y + LINE_SPACING * 2} r={5} fill={colors.primary} opacity="0.9" />
        <Line x1={77} y1={START_Y} x2={77} y2={START_Y + LINE_SPACING * 2} stroke={colors.primary} strokeWidth="1.5" />
        <Circle cx={100} cy={START_Y + LINE_SPACING * 1} r={5} fill={colors.primary} opacity="0.9" />
        <Line x1={105} y1={START_Y - 20} x2={105} y2={START_Y + LINE_SPACING} stroke={colors.primary} strokeWidth="1.5" />
        <Circle cx={130} cy={START_Y + LINE_SPACING * 3} r={5} fill={colors.primaryLight} opacity="0.9" />
        <Line x1={135} y1={START_Y + LINE_SPACING} x2={135} y2={START_Y + LINE_SPACING * 3} stroke={colors.primaryLight} strokeWidth="1.5" />
        <Path d="M 158 35 L 172 35 M 168 28 L 176 35 L 168 42" stroke="url(#exportGrad)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      </Svg>
    </View>
  );
}

function PremiumBadge() {
  const glow = useSharedValue(0.6);
  useEffect(() => {
    glow.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 1000, easing: Easing.inOut(Easing.sin) }),
        withTiming(0.6, { duration: 1000, easing: Easing.inOut(Easing.sin) }),
      ),
      -1, false,
    );
  }, []);
  const style = useAnimatedStyle(() => ({ opacity: glow.value }));
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <Animated.View style={[style, {
        shadowColor: colors.accent, shadowRadius: 8, shadowOpacity: 1, elevation: 6,
        borderColor: colors.accent, borderWidth: 1, borderRadius: 20,
        paddingHorizontal: 12, paddingVertical: 4,
      }]}>
        <Caption style={{ color: colors.accent, fontWeight: '700', letterSpacing: 2 }}>PREMIUM</Caption>
      </Animated.View>
      <Caption style={{ color: colors.textMuted }}>feature</Caption>
    </View>
  );
}

interface ExportSlideProps {
  active?: boolean;
}

export function ExportSlide({ active }: ExportSlideProps) {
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
        <View style={styles.visualWrap}>
          <StaffVisual active={active} />
          <View style={{ marginTop: 16, flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 20, borderColor: colors.accent, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 6 }}>
            <Caption style={{ color: colors.accent, fontWeight: '600' }}>+3 semitones</Caption>
          </View>
          <View style={{ marginTop: 8 }}>
            <PremiumBadge />
          </View>
        </View>
        <View style={styles.textBlock}>
          <Display style={{ color: '#FFFFFF', textAlign: 'center', fontSize: 30, fontWeight: '800' }} primary>
            Export &amp;{'\n'}Transpose
          </Display>
          <Body style={{ color: 'rgba(180,170,220,0.65)', textAlign: 'center', lineHeight: 22 }}>
            Save as PDF, share with your band and transpose to any key in one tap.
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
    gap: 36,
    width: '100%',
  },
  visualWrap: {
    alignItems: 'center',
  },
  textBlock: {
    alignItems: 'center',
    gap: 12,
  },
});
