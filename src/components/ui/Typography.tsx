import React from 'react';
import { Text as RNText, TextProps } from 'react-native';

interface TypographyProps extends Omit<TextProps, 'className'> {
  children: React.ReactNode;
  className?: string;
  muted?: boolean;
  accent?: boolean;
  primary?: boolean;
}

// Base Text — resolves semantic color variants + dark mode
export function Text({
  children,
  className = '',
  muted,
  accent,
  primary,
  ...props
}: TypographyProps) {
  const colorClass = accent
    ? 'text-accent'
    : primary
    ? 'text-primary'
    : muted
    ? 'text-text-muted dark:text-text-muted-d'
    : 'text-text-primary dark:text-text-primary-d';

  return (
    <RNText
      className={[colorClass, className].filter(Boolean).join(' ')}
      {...props}
    >
      {children}
    </RNText>
  );
}

export function Display({ className = '', ...props }: TypographyProps) {
  return (
    <Text
      className={`text-5xl font-bold tracking-tight ${className}`}
      {...props}
    />
  );
}

export function Title({ className = '', ...props }: TypographyProps) {
  return (
    <Text
      className={`text-3xl font-bold tracking-tight ${className}`}
      {...props}
    />
  );
}

export function Subtitle({ className = '', ...props }: TypographyProps) {
  return (
    <Text
      className={`text-xl font-semibold tracking-normal ${className}`}
      {...props}
    />
  );
}

export function Heading({ className = '', ...props }: TypographyProps) {
  return (
    <Text className={`text-lg font-semibold ${className}`} {...props} />
  );
}

export function Body({ className = '', ...props }: TypographyProps) {
  return (
    <Text
      className={`text-md font-regular leading-relaxed ${className}`}
      {...props}
    />
  );
}

export function BodySmall({ className = '', ...props }: TypographyProps) {
  return (
    <Text
      className={`text-sm font-regular leading-relaxed ${className}`}
      {...props}
    />
  );
}

export function Label({ className = '', ...props }: TypographyProps) {
  return (
    <Text
      className={`text-sm font-medium tracking-wide ${className}`}
      {...props}
    />
  );
}

export function Caption({ className = '', ...props }: TypographyProps) {
  return (
    <Text
      className={`text-xs font-regular tracking-wide text-text-muted dark:text-text-muted-d ${className}`}
      {...props}
    />
  );
}

export function Overline({ className = '', ...props }: TypographyProps) {
  return (
    <Text
      className={`text-2xs font-semibold tracking-widest uppercase text-text-muted dark:text-text-muted-d ${className}`}
      {...props}
    />
  );
}
