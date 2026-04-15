import React from 'react';
import { View, Dimensions } from 'react-native';
import Animated, {
  useAnimatedStyle,
  interpolate,
  SharedValue,
} from 'react-native-reanimated';
import { colors } from '@/theme/colors';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface DotProps {
  index: number;
  scrollX: SharedValue<number>;
  count: number;
}

function Dot({ index, scrollX, count }: DotProps) {
  const dotStyle = useAnimatedStyle(() => {
    const inputRange = [
      (index - 1) * SCREEN_WIDTH,
      index * SCREEN_WIDTH,
      (index + 1) * SCREEN_WIDTH,
    ];

    const width = interpolate(
      scrollX.value,
      inputRange,
      [6, 22, 6],
      'clamp',
    );

    const opacity = interpolate(
      scrollX.value,
      inputRange,
      [0.3, 1, 0.3],
      'clamp',
    );

    return { width, opacity };
  });

  return (
    <Animated.View
      style={[
        dotStyle,
        {
          height: 6,
          borderRadius: 3,
          backgroundColor: colors.primary,
          marginHorizontal: 3,
        },
      ]}
    />
  );
}

interface SlideIndicatorProps {
  count: number;
  scrollX: SharedValue<number>;
}

export function SlideIndicator({ count, scrollX }: SlideIndicatorProps) {
  return (
    <View className="flex-row items-center justify-center">
      {Array.from({ length: count }).map((_, i) => (
        <Dot key={i} index={i} scrollX={scrollX} count={count} />
      ))}
    </View>
  );
}
