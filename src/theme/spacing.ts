// Base unit: 4px
const BASE = 4;

export const spacing = {
  0: 0,
  px: 1,
  0.5: BASE * 0.5,  // 2
  1: BASE * 1,       // 4
  1.5: BASE * 1.5,  // 6
  2: BASE * 2,       // 8
  2.5: BASE * 2.5,  // 10
  3: BASE * 3,       // 12
  3.5: BASE * 3.5,  // 14
  4: BASE * 4,       // 16
  5: BASE * 5,       // 20
  6: BASE * 6,       // 24
  7: BASE * 7,       // 28
  8: BASE * 8,       // 32
  9: BASE * 9,       // 36
  10: BASE * 10,     // 40
  11: BASE * 11,     // 44
  12: BASE * 12,     // 48
  14: BASE * 14,     // 56
  16: BASE * 16,     // 64
  20: BASE * 20,     // 80
  24: BASE * 24,     // 96
  28: BASE * 28,     // 112
  32: BASE * 32,     // 128
  36: BASE * 36,     // 144
  40: BASE * 40,     // 160
  48: BASE * 48,     // 192
  56: BASE * 56,     // 224
  64: BASE * 64,     // 256
} as const;

// Named semantic aliases
export const space = {
  none: spacing[0],
  xxs: spacing[1],
  xs: spacing[2],
  sm: spacing[3],
  md: spacing[4],
  lg: spacing[6],
  xl: spacing[8],
  '2xl': spacing[10],
  '3xl': spacing[12],
  '4xl': spacing[16],
  '5xl': spacing[20],
  '6xl': spacing[24],
} as const;

export type SpacingToken = keyof typeof spacing;
export type SpaceToken = keyof typeof space;
