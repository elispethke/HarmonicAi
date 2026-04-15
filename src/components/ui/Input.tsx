import React, { useState, forwardRef } from 'react';
import {
  TextInput,
  TextInputProps,
  View,
  Pressable,
} from 'react-native';
import { shadows } from '@/theme/shadows';
import { darkColors } from '@/theme/colors';
import { Text } from './Typography';

interface InputProps extends TextInputProps {
  label?: string;
  hint?: string;
  error?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  onRightIconPress?: () => void;
  dark?: boolean; // true when rendered on dark background
}

export const Input = forwardRef<TextInput, InputProps>(function Input({
  label,
  hint,
  error,
  leftIcon,
  rightIcon,
  onRightIconPress,
  style,
  dark: isDark = true, // default dark since app is primarily dark
  ...props
}: InputProps, ref) {
  const [focused, setFocused] = useState(false);
  const hasError = !!error;

  const placeholderColor = isDark ? darkColors.textMuted : '#6B62A0';

  return (
    <View className="gap-1.5 w-full">
      {label && (
        <Text className="text-sm font-medium text-text-secondary dark:text-text-secondary-d tracking-wide">
          {label}
        </Text>
      )}

      <View
        style={
          focused && !hasError
            ? shadows.glowPrimary
            : hasError
            ? shadows.glowError
            : shadows.none
        }
        className={[
          'flex-row items-center rounded-xl border',
          'bg-surface dark:bg-surface-d',
          hasError
            ? 'border-error'
            : focused
            ? 'border-primary'
            : 'border-border dark:border-border-d',
          leftIcon ? 'pl-3' : '',
          rightIcon ? 'pr-3' : '',
        ]
          .filter(Boolean)
          .join(' ')}
      >
        {leftIcon && (
          <View className="mr-2 opacity-60">{leftIcon}</View>
        )}

        <TextInput
          ref={ref}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholderTextColor={placeholderColor}
          selectionColor={darkColors.primary}
          cursorColor={darkColors.primary}
          className="flex-1 h-12 text-md text-text-primary dark:text-text-primary-d font-regular px-4"
          style={[{ fontFamily: undefined }, typeof style === 'object' ? style : undefined]}
          {...props}
        />

        {rightIcon && (
          <Pressable
            onPress={onRightIconPress}
            className="ml-2 p-1 active:opacity-60"
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            {rightIcon}
          </Pressable>
        )}
      </View>

      {(hint || error) && (
        <Text
          className={[
            'text-xs tracking-wide',
            hasError
              ? 'text-error'
              : 'text-text-muted dark:text-text-muted-d',
          ].join(' ')}
        >
          {error ?? hint}
        </Text>
      )}
    </View>
  );
});
