// ─── Palette ─────────────────────────────────────────────────────────────────

export const palette = {
  black: '#000000',
  white: '#FFFFFF',

  // Purple brand scale
  purple950: '#0A0620',
  purple900: '#120A38',
  purple850: '#170D42',
  purple800: '#1C1250',
  purple750: '#211860',
  purple700: '#2A206E',
  purple650: '#332878',
  purple600: '#3C3080',
  purple550: '#504888',
  purple500: '#6B62A0',
  purple400: '#7763ED',
  purple350: '#9882F8',
  purple300: '#B5A8FA',
  purple200: '#C8C4E0',
  purple100: '#EDE8FF',
  purple50: '#F5F3FF',

  // Cyan accent
  cyan: '#00D4FF',
  cyanDeep: '#0098B8',
  cyanLight: '#80EAFF',
  cyanGlow: 'rgba(0,212,255,0.15)',

  // Feedback
  success: '#00C896',
  successGlow: 'rgba(0,200,150,0.15)',
  warning: '#F5A623',
  warningGlow: 'rgba(245,166,35,0.15)',
  error: '#FF4D6A',
  errorGlow: 'rgba(255,77,106,0.15)',
} as const;

// ─── Dark mode colors (primary theme) ────────────────────────────────────────

export const darkColors = {
  background: palette.purple850,         // #170D42
  backgroundElevated: palette.purple800, // #1C1250
  surface: palette.purple750,            // #211860
  surfaceElevated: palette.purple700,    // #2A206E
  surfaceOverlay: palette.purple650,     // #332878
  border: palette.purple600,             // #3C3080
  borderStrong: '#5040A0',
  borderSubtle: palette.purple700,
  muted: palette.purple550,              // #504888
  mutedStrong: palette.purple500,        // #6B62A0

  primary: palette.purple400,            // #7763ED
  primaryDeep: '#5A48D4',
  primaryLight: palette.purple350,       // #9882F8
  primaryGlow: 'rgba(119,99,237,0.2)',

  accent: palette.cyan,
  accentDeep: palette.cyanDeep,
  accentLight: palette.cyanLight,
  accentGlow: palette.cyanGlow,

  textPrimary: palette.white,
  textSecondary: palette.purple200,      // #C8C4E0
  textMuted: '#8C84B8',
  textDisabled: '#5E5894',
  textInverse: palette.purple950,

  success: palette.success,
  successGlow: palette.successGlow,
  warning: palette.warning,
  warningGlow: palette.warningGlow,
  error: palette.error,
  errorGlow: palette.errorGlow,

  transparent: 'transparent',
  overlay: 'rgba(0,0,0,0.75)',
} as const;

// ─── Light mode colors ────────────────────────────────────────────────────────

export const lightColors = {
  background: palette.purple50,          // #F5F3FF
  backgroundElevated: palette.purple100, // #EDE8FF
  surface: palette.white,
  surfaceElevated: '#F8F5FF',
  surfaceOverlay: palette.purple100,
  border: '#DDD8F8',
  borderStrong: '#C4BCE0',
  borderSubtle: '#F0EDFF',
  muted: '#B8B0D8',
  mutedStrong: '#9088C0',

  primary: palette.purple400,            // #7763ED (same)
  primaryDeep: '#5A48D4',
  primaryLight: palette.purple350,
  primaryGlow: 'rgba(119,99,237,0.15)',

  accent: palette.cyan,
  accentDeep: palette.cyanDeep,
  accentLight: palette.cyanLight,
  accentGlow: palette.cyanGlow,

  textPrimary: palette.purple950,        // #0A0620
  textSecondary: '#3A2D70',
  textMuted: '#6B62A0',
  textDisabled: '#A098CC',
  textInverse: palette.white,

  success: palette.success,
  successGlow: palette.successGlow,
  warning: palette.warning,
  warningGlow: palette.warningGlow,
  error: palette.error,
  errorGlow: palette.errorGlow,

  transparent: 'transparent',
  overlay: 'rgba(0,0,0,0.5)',
} as const;

// ─── Default export: dark (primary) ──────────────────────────────────────────
// For use in JS (shadow styles, placeholder colors, etc.)
// Never use these as Tailwind class values — use tokens from the config instead.

export const colors = darkColors;

export type ColorToken = keyof typeof darkColors;
