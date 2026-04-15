export const radius = {
  none: 0,
  xs: 4,
  sm: 6,
  md: 10,
  lg: 14,
  xl: 18,
  '2xl': 24,
  '3xl': 32,
  full: 9999,
} as const;

// Semantic aliases
export const rounded = {
  none: radius.none,
  subtle: radius.xs,
  sm: radius.sm,
  default: radius.md,
  lg: radius.lg,
  xl: radius.xl,
  card: radius['2xl'],
  modal: radius['3xl'],
  pill: radius.full,
} as const;

export type RadiusToken = keyof typeof radius;
export type RoundedToken = keyof typeof rounded;
