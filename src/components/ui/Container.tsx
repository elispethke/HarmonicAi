import React from 'react';
import { View, ViewProps, ScrollView, ScrollViewProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type ContainerVariant = 'screen' | 'section' | 'row' | 'center';

interface ContainerProps extends Omit<ViewProps, 'className'> {
  variant?: ContainerVariant;
  safe?: boolean;
  scroll?: boolean;
  scrollProps?: Omit<ScrollViewProps, 'children'>;
  children: React.ReactNode;
  className?: string;
  px?: boolean;
}

const variantStyles: Record<ContainerVariant, string> = {
  screen: 'flex-1 bg-background dark:bg-background-d',
  section: 'w-full',
  row: 'flex-row items-center',
  center: 'flex-1 items-center justify-center',
};

export function Container({
  variant = 'screen',
  safe = false,
  scroll = false,
  scrollProps,
  children,
  className = '',
  px = true,
  style,
  ...props
}: ContainerProps) {
  const insets = useSafeAreaInsets();

  const safeStyle = safe
    ? {
        paddingTop: insets.top,
        paddingBottom: insets.bottom,
        paddingLeft: insets.left,
        paddingRight: insets.right,
      }
    : undefined;

  const baseClass = [
    variantStyles[variant],
    px ? 'px-5' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  if (scroll) {
    return (
      <ScrollView
        className={baseClass}
        style={[safeStyle, typeof style === 'object' ? style : undefined]}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ flexGrow: 1 }}
        {...scrollProps}
      >
        {children}
      </ScrollView>
    );
  }

  return (
    <View
      className={baseClass}
      style={[safeStyle, typeof style === 'object' ? style : undefined]}
      {...props}
    >
      {children}
    </View>
  );
}
