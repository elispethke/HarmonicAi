import React, { useCallback, useRef, useState } from 'react';
import {
  View,
  ScrollView,
  Dimensions,
  Pressable,
  NativeSyntheticEvent,
  NativeScrollEvent,
  StyleSheet,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedScrollHandler,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SlideIndicator } from './components/SlideIndicator';
import { WelcomeSlide } from './components/slides/WelcomeSlide';
import { DetectKeySlide } from './components/slides/DetectKeySlide';
import { ChordsSlide } from './components/slides/ChordsSlide';
import { ExportSlide } from './components/slides/ExportSlide';
import { CTASlide } from './components/slides/CTASlide';
import { Caption } from '@/components/ui/Typography';
import { Button } from '@/components/ui/Button';
import { useOnboardingStorage } from './hooks/useOnboardingStorage';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const SLIDE_COUNT = 5;
const LAST_SLIDE = SLIDE_COUNT - 1;

const AnimatedScrollView = Animated.createAnimatedComponent(ScrollView);

interface OnboardingScreenProps {
  onComplete: () => void;
}

export function OnboardingScreen({ onComplete }: OnboardingScreenProps) {
  const insets = useSafeAreaInsets();
  const { markCompleted } = useOnboardingStorage();

  const scrollRef = useRef<ScrollView>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const scrollX = useSharedValue(0);

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrollX.value = event.contentOffset.x;
    },
  });

  const handleMomentumEnd = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const index = Math.round(e.nativeEvent.contentOffset.x / SCREEN_WIDTH);
      setActiveIndex(index);
    },
    [],
  );

  const goToSlide = useCallback((index: number) => {
    scrollRef.current?.scrollTo({ x: index * SCREEN_WIDTH, animated: true });
    setActiveIndex(index);
  }, []);

  const handleNext = useCallback(() => {
    if (activeIndex < LAST_SLIDE) goToSlide(activeIndex + 1);
  }, [activeIndex, goToSlide]);

  const handleSkip = useCallback(() => goToSlide(LAST_SLIDE), [goToSlide]);

  const handleComplete = useCallback(async () => {
    await markCompleted();
    onComplete();
  }, [markCompleted, onComplete]);

  const isLastSlide = activeIndex === LAST_SLIDE;

  return (
    <View style={styles.root}>
      <LinearGradient
        colors={['#1A1050', '#170D42', '#0F0830']}
        style={StyleSheet.absoluteFill}
        start={{ x: 0.3, y: 0 }}
        end={{ x: 0.7, y: 1 }}
      />

      {/* Skip button */}
      {!isLastSlide && (
        <Pressable
          onPress={handleSkip}
          style={[styles.skipBtn, { top: insets.top + 14 }]}
          hitSlop={{ top: 8, bottom: 8, left: 12, right: 8 }}
        >
          <Caption style={{ color: 'rgba(180,170,220,0.7)', fontSize: 14 }}>Skip</Caption>
        </Pressable>
      )}

      {/* Slides */}
      <AnimatedScrollView
        ref={scrollRef as any}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={scrollHandler}
        onMomentumScrollEnd={handleMomentumEnd}
        decelerationRate="fast"
        style={styles.scrollView}
      >
        <WelcomeSlide active={activeIndex === 0} />
        <DetectKeySlide active={activeIndex === 1} />
        <ChordsSlide active={activeIndex === 2} />
        <ExportSlide active={activeIndex === 3} />
        <CTASlide active={activeIndex === 4} onComplete={handleComplete} />
      </AnimatedScrollView>

      {/* Bottom nav — absolutely positioned so it never clips slides */}
      <View
        style={[
          styles.bottomNav,
          { paddingBottom: Math.max(insets.bottom + 16, 32) },
        ]}
      >
        <SlideIndicator count={SLIDE_COUNT} scrollX={scrollX} />

        {!isLastSlide && (
          <Button variant="primary" size="lg" fullWidth onPress={handleNext}>
            Continue
          </Button>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#170D42',
  },
  skipBtn: {
    position: 'absolute',
    right: 20,
    zIndex: 10,
  },
  scrollView: {
    flex: 1,
  },
  bottomNav: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 24,
    gap: 16,
    zIndex: 10,
  },
});
