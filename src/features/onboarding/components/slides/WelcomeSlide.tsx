import React, { useEffect } from 'react';
import { View, Dimensions, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { LogoMark } from '@/components/ui/LogoMark';
import { Display, Body, Caption } from '@/components/ui/Typography';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

interface WelcomeSlideProps {
  active?: boolean;
}

export function WelcomeSlide({ active }: WelcomeSlideProps) {
  const opacity = useSharedValue(1);
  const translateY = useSharedValue(0);

  useEffect(() => {
    if (!active) {
      opacity.value = withTiming(0, { duration: 250 });
      translateY.value = withTiming(28, { duration: 250 });
    } else {
      opacity.value = withTiming(1, { duration: 400, easing: Easing.out(Easing.cubic) });
      translateY.value = withTiming(0, { duration: 400, easing: Easing.out(Easing.cubic) });
    }
  }, [active]);

  const contentStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }],
  }));

  return (
    <View style={styles.slide}>
      <Animated.View style={[contentStyle, styles.content]}>
        {/* Logo */}
        <LogoMark size={110} animate glowIntensity="strong" />

        {/* Text */}
        <View style={styles.textBlock}>
          <Display style={{ color: '#FFFFFF', fontSize: 34, fontWeight: '800', letterSpacing: -0.8, textAlign: 'center' }}>
            HarmoniqAI
          </Display>
          <Caption
            style={{ color: 'rgba(180,170,220,0.8)', letterSpacing: 3, textAlign: 'center', fontSize: 12 }}
          >
            MUSICAL INTELLIGENCE
          </Caption>
          <View style={styles.divider} />
          <Body style={{ color: 'rgba(180,170,220,0.65)', textAlign: 'center', lineHeight: 22 }}>
            Sing a melody or paste a YouTube link — get the key, chords and full cifra in seconds.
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
    paddingHorizontal: 36,
    paddingBottom: 120, // space for bottom nav
  },
  content: {
    alignItems: 'center',
    gap: 28,
    width: '100%',
  },
  textBlock: {
    alignItems: 'center',
    gap: 10,
    width: '100%',
  },
  divider: {
    width: 40,
    height: 1,
    backgroundColor: 'rgba(119,99,237,0.4)',
    marginVertical: 4,
  },
});
