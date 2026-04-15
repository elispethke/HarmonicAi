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
import Svg, { Rect, Line, Circle, Defs, LinearGradient, Stop } from 'react-native-svg';
import { Display, Body, Caption } from '@/components/ui/Typography';
import { colors } from '@/theme/colors';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

const FRET_COUNT = 5;
const STRING_COUNT = 6;
const CELL_W = 28;
const CELL_H = 24;
const SVG_W = STRING_COUNT * CELL_W + 20;
const SVG_H = FRET_COUNT * CELL_H + 40;
const DOTS = [{ string: 1, fret: 2 }, { string: 2, fret: 2 }, { string: 3, fret: 2 }];
const OPEN_STRINGS = [0, 5];

function ChordDiagram({ active }: { active?: boolean }) {
  const opacity = useSharedValue(0);

  useEffect(() => {
    if (!active) return;
    opacity.value = withDelay(200, withTiming(1, { duration: 500 }));
  }, [active]);

  const opacityStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));
  const OFFSET_X = 10;
  const OFFSET_Y = 30;

  return (
    <Animated.View style={opacityStyle}>
      <Svg width={SVG_W} height={SVG_H} viewBox={`0 0 ${SVG_W} ${SVG_H}`}>
        <Defs>
          <LinearGradient id="dotGrad" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor={colors.primaryLight} />
            <Stop offset="100%" stopColor={colors.primary} />
          </LinearGradient>
        </Defs>
        <Rect x={OFFSET_X} y={OFFSET_Y - 4} width={(STRING_COUNT - 1) * CELL_W} height={4} rx={2} fill={colors.textSecondary} />
        {Array.from({ length: FRET_COUNT + 1 }).map((_, i) => (
          <Line key={i} x1={OFFSET_X} y1={OFFSET_Y + i * CELL_H} x2={OFFSET_X + (STRING_COUNT - 1) * CELL_W} y2={OFFSET_Y + i * CELL_H} stroke={colors.border} strokeWidth="1" />
        ))}
        {Array.from({ length: STRING_COUNT }).map((_, i) => (
          <Line key={i} x1={OFFSET_X + i * CELL_W} y1={OFFSET_Y} x2={OFFSET_X + i * CELL_W} y2={OFFSET_Y + FRET_COUNT * CELL_H} stroke={colors.border} strokeWidth="1" />
        ))}
        {OPEN_STRINGS.map((s) => (
          <Circle key={s} cx={OFFSET_X + s * CELL_W} cy={OFFSET_Y - 14} r={5} fill="none" stroke={colors.textMuted} strokeWidth="1.5" />
        ))}
        {DOTS.map((dot, i) => (
          <Circle key={i} cx={OFFSET_X + dot.string * CELL_W} cy={OFFSET_Y + (dot.fret - 0.5) * CELL_H} r={9} fill="url(#dotGrad)" />
        ))}
      </Svg>
    </Animated.View>
  );
}

function ProBadge() {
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
      <Animated.View style={[style, { shadowColor: colors.primary, shadowRadius: 8, shadowOpacity: 1, elevation: 6, backgroundColor: colors.primary, paddingHorizontal: 12, paddingVertical: 4, borderRadius: 20 }]}>
        <Caption style={{ color: '#FFFFFF', fontWeight: '700', letterSpacing: 2 }}>PRO</Caption>
      </Animated.View>
      <Caption style={{ color: colors.textMuted }}>feature</Caption>
    </View>
  );
}

interface ChordsSlideProps {
  active?: boolean;
}

export function ChordsSlide({ active }: ChordsSlideProps) {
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
        <View style={styles.cardWrap}>
          <Caption style={{ fontSize: 12, fontWeight: '600', color: colors.textMuted, letterSpacing: 2, marginBottom: 16 }}>
            A MAJOR
          </Caption>
          <View style={{
            backgroundColor: colors.surface, borderRadius: 16,
            borderWidth: 1, borderColor: colors.border, padding: 24,
            shadowColor: colors.primary, shadowRadius: 20, shadowOpacity: 0.3, elevation: 8,
          }}>
            <ChordDiagram active={active} />
          </View>
          <View style={{ marginTop: 12 }}>
            <ProBadge />
          </View>
        </View>
        <View style={styles.textBlock}>
          <Display style={{ color: '#FFFFFF', textAlign: 'center', fontSize: 30, fontWeight: '800' }} primary>
            Unlock Every{'\n'}Chord
          </Display>
          <Body style={{ color: 'rgba(180,170,220,0.65)', textAlign: 'center', lineHeight: 22 }}>
            See the exact chords that match your vocal range — in real time as you sing.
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
  cardWrap: {
    alignItems: 'center',
  },
  textBlock: {
    alignItems: 'center',
    gap: 12,
  },
});
