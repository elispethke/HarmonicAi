import React from 'react';
import { Pressable, PressableProps, View, ViewProps } from 'react-native';
import { shadows } from '@/theme/shadows';

type CardVariant = 'default' | 'elevated' | 'outlined' | 'ghost';

interface BaseCardProps {
  variant?: CardVariant;
  glow?: 'primary' | 'accent' | 'success' | 'none';
  children: React.ReactNode;
  className?: string;
}

interface StaticCardProps
  extends BaseCardProps,
    Omit<ViewProps, 'className' | 'children'> {
  pressable?: false;
}

interface PressableCardProps
  extends BaseCardProps,
    Omit<PressableProps, 'children' | 'className'> {
  pressable: true;
}

type CardProps = StaticCardProps | PressableCardProps;

const variantStyles: Record<CardVariant, string> = {
  default:  'bg-surface dark:bg-surface-d border border-border dark:border-border-d',
  elevated: 'bg-surface-elevated dark:bg-surface-elevated-d border border-border dark:border-border-d',
  outlined: 'bg-transparent border border-border-strong dark:border-border-strong-d',
  ghost:    'bg-transparent border border-transparent',
};

const glowMap = {
  primary: shadows.glowPrimary,
  accent:  shadows.glowAccent,
  success: shadows.glowSuccess,
  none:    shadows.none,
} as const;

export function Card({
  variant = 'default',
  glow = 'none',
  children,
  className = '',
  pressable,
  ...props
}: CardProps) {
  const baseClass = [
    'rounded-2xl p-4',
    variantStyles[variant],
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const shadowStyle = glowMap[glow];

  if (pressable) {
    return (
      <Pressable
        style={[shadowStyle, shadows.card]}
        className={`${baseClass} active:opacity-80`}
        {...(props as Omit<PressableProps, 'children' | 'className'>)}
      >
        {children}
      </Pressable>
    );
  }

  return (
    <View
      style={[shadowStyle, shadows.card]}
      className={baseClass}
      {...(props as Omit<ViewProps, 'className'>)}
    >
      {children}
    </View>
  );
}
