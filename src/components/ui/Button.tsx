import React from 'react';
import {
  Pressable,
  ActivityIndicator,
  PressableProps,
  View,
} from 'react-native';
import { shadows } from '@/theme/shadows';
import { Text } from './Typography';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends Omit<PressableProps, 'children'> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  disabled?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  children: string;
  fullWidth?: boolean;
}

const variantStyles: Record<ButtonVariant, string> = {
  primary:   'bg-primary border border-primary active:opacity-80',
  secondary: 'bg-surface dark:bg-surface-d border border-border dark:border-border-d active:opacity-80',
  ghost:     'bg-transparent border border-transparent active:bg-surface-overlay dark:active:bg-surface-overlay-d',
  danger:    'bg-error border border-error active:opacity-80',
};

const variantTextStyles: Record<ButtonVariant, string> = {
  primary:   'text-white font-semibold',
  secondary: 'text-text-primary dark:text-text-primary-d font-medium',
  ghost:     'text-primary font-medium',
  danger:    'text-white font-semibold',
};

const sizeStyles: Record<ButtonSize, string> = {
  sm: 'h-9 px-4 rounded-lg gap-1.5',
  md: 'h-11 px-5 rounded-xl gap-2',
  lg: 'h-14 px-7 rounded-2xl gap-2.5',
};

const sizeTextStyles: Record<ButtonSize, string> = {
  sm: 'text-sm',
  md: 'text-md',
  lg: 'text-lg',
};

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  leftIcon,
  rightIcon,
  children,
  fullWidth = false,
  style,
  ...props
}: ButtonProps) {
  const isDisabled = disabled || loading;

  const glowStyle =
    variant === 'primary' && !isDisabled
      ? shadows.glowPrimary
      : variant === 'danger' && !isDisabled
      ? shadows.glowError
      : undefined;

  return (
    <Pressable
      disabled={isDisabled}
      style={[
        glowStyle,
        typeof style === 'object' ? style : undefined,
      ]}
      className={[
        'flex-row items-center justify-center',
        variantStyles[variant],
        sizeStyles[size],
        fullWidth ? 'w-full' : 'self-start',
        isDisabled ? 'opacity-40' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      {...props}
    >
      {loading ? (
        <ActivityIndicator
          size="small"
          color={variant === 'primary' || variant === 'danger' ? '#FFFFFF' : '#7763ED'}
        />
      ) : (
        <>
          {leftIcon && <View>{leftIcon}</View>}
          <Text
            className={[
              variantTextStyles[variant],
              sizeTextStyles[size],
            ].join(' ')}
          >
            {children}
          </Text>
          {rightIcon && <View>{rightIcon}</View>}
        </>
      )}
    </Pressable>
  );
}
