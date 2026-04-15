import React, { useState, useCallback, forwardRef } from 'react';
import {
  TextInput,
  TextInputProps,
  View,
  Pressable,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { colors } from '@/theme/colors';
import { shadows } from '@/theme/shadows';
import { Text, Label, Caption } from '@/components/ui/Typography';

interface AuthInputProps extends Omit<TextInputProps, 'secureTextEntry' | 'className'> {
  label: string;
  error?: string;
  hint?: string;
  type?: 'email' | 'password' | 'text';
  leftSlot?: React.ReactNode;
  onBlur?: () => void;
}

const EyeIcon = ({ visible }: { visible: boolean }) => (
  <Text className="text-text-muted text-lg">{visible ? '👁' : '🙈'}</Text>
);

export const AuthInput = forwardRef<TextInput, AuthInputProps>(function AuthInput({
  label,
  error,
  hint,
  type = 'text',
  leftSlot,
  onBlur,
  onChangeText,
  value,
  ...props
}, ref) {
  const [focused, setFocused] = useState(false);
  const [passwordVisible, setPasswordVisible] = useState(false);

  const isPassword = type === 'password';
  const hasError = !!error;

  // Border color animation
  const borderOpacity = useSharedValue(0);
  const borderAnimStyle = useAnimatedStyle(() => ({
    opacity: borderOpacity.value,
  }));

  const handleFocus = useCallback(() => {
    setFocused(true);
    borderOpacity.value = withTiming(1, {
      duration: 200,
      easing: Easing.out(Easing.quad),
    });
  }, []);

  const handleBlur = useCallback(() => {
    setFocused(false);
    borderOpacity.value = withTiming(0, {
      duration: 200,
      easing: Easing.out(Easing.quad),
    });
    onBlur?.();
  }, [onBlur]);

  const togglePasswordVisibility = useCallback(() => {
    setPasswordVisible((v) => !v);
  }, []);

  const containerBorderClass = hasError
    ? 'border-error'
    : focused
    ? 'border-primary'
    : 'border-border';

  return (
    <View className="w-full gap-1.5">
      <Label className="text-text-secondary">{label}</Label>

      <View
        style={
          hasError
            ? shadows.glowError
            : focused
            ? shadows.glowPrimary
            : shadows.none
        }
        className={`flex-row items-center bg-surface border rounded-xl overflow-hidden ${containerBorderClass}`}
      >
        {/* Animated focus indicator — left accent line */}
        <Animated.View
          style={[
            borderAnimStyle,
            {
              position: 'absolute',
              left: 0,
              top: 0,
              bottom: 0,
              width: 2,
              backgroundColor: hasError ? colors.error : colors.primary,
              borderTopLeftRadius: 12,
              borderBottomLeftRadius: 12,
            },
          ]}
        />

        {leftSlot && (
          <View className="pl-4 opacity-50">{leftSlot}</View>
        )}

        <TextInput
          ref={ref}
          value={value}
          onChangeText={onChangeText}
          onFocus={handleFocus}
          onBlur={handleBlur}
          secureTextEntry={isPassword && !passwordVisible}
          keyboardType={type === 'email' ? 'email-address' : 'default'}
          autoCapitalize={type === 'email' ? 'none' : 'sentences'}
          autoCorrect={type !== 'email'}
          placeholderTextColor={colors.textMuted}
          selectionColor={colors.primary}
          cursorColor={colors.primary}
          className="flex-1 h-12 text-md text-text-primary px-4"
          {...props}
        />

        {isPassword && (
          <Pressable
            onPress={togglePasswordVisibility}
            className="pr-4 pl-2 h-12 items-center justify-center active:opacity-60"
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 0 }}
          >
            <EyeIcon visible={passwordVisible} />
          </Pressable>
        )}
      </View>

      {(error || hint) && (
        <Caption
          className={hasError ? 'text-error' : 'text-text-muted'}
        >
          {error ?? hint}
        </Caption>
      )}
    </View>
  );
});
