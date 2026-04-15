import React, { useEffect } from 'react';
import { View, Dimensions, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withRepeat,
  withSequence,
  Easing,
} from 'react-native-reanimated';
import { Display, Body, Caption } from '@/components/ui/Typography';
import { Button } from '@/components/ui/Button';
import { LogoMark } from '@/components/ui/LogoMark';
import { colors } from '@/theme/colors';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

function FeatureRow({ icon, text }: { icon: string; text: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <View style={{
        width: 32, height: 32, borderRadius: 10,
        backgroundColor: `${colors.primary}22`, alignItems: 'center', justifyContent: 'center',
      }}>
        <Caption style={{ fontSize: 15 }}>{icon}</Caption>
      </View>
      <Body style={{ color: 'rgba(180,170,220,0.8)', flex: 1 }}>{text}</Body>
    </View>
  );
}

interface CTASlideProps {
  active?: boolean;
  onComplete: () => void;
}

export function CTASlide({ active, onComplete }: CTASlideProps) {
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
        {/* Logo small */}
        <LogoMark size={72} animate glowIntensity="normal" />

        {/* Headlines */}
        <View style={styles.textBlock}>
          <Display style={{ color: '#FFFFFF', textAlign: 'center', fontSize: 30, fontWeight: '800', letterSpacing: -0.5 }}>
            Ready to{'\n'}Start Playing?
          </Display>
          <Body style={{ color: 'rgba(180,170,220,0.65)', textAlign: 'center', lineHeight: 22 }}>
            Everything unlocked. Sing, analyze, export.
          </Body>
        </View>

        {/* Feature highlights */}
        <View style={styles.features}>
          <FeatureRow icon="🎵" text="Detect your vocal key by singing" />
          <FeatureRow icon="🔗" text="Analyze any song via YouTube link" />
          <FeatureRow icon="📄" text="Export cifra & tablature as PDF" />
          <FeatureRow icon="🎸" text="Transpose to any key instantly" />
        </View>

        {/* CTA */}
        <View style={styles.ctaWrap}>
          <Button variant="primary" size="lg" fullWidth onPress={onComplete}>
            Get Started
          </Button>
          <Caption style={{ color: colors.textDisabled, textAlign: 'center', fontSize: 12 }}>
            No credit card required · Cancel anytime
          </Caption>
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
    paddingBottom: 80,
  },
  inner: {
    alignItems: 'center',
    gap: 28,
    width: '100%',
  },
  textBlock: {
    alignItems: 'center',
    gap: 8,
  },
  features: {
    width: '100%',
    gap: 14,
    backgroundColor: 'rgba(33,24,96,0.5)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(60,48,128,0.6)',
    padding: 20,
  },
  ctaWrap: {
    width: '100%',
    gap: 10,
  },
});
