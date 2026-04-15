import { useThemeStore } from '@/store';
import { darkColors, lightColors } from '@/theme/colors';

/**
 * Returns the correct color tokens for the current theme.
 * Use this hook in any component that needs to adapt to light/dark mode.
 *
 * Usage:
 *   const c = useThemeColors();
 *   style={{ backgroundColor: c.background }}
 */
export function useThemeColors() {
  const isDark = useThemeStore((s) => s.isDark);
  return isDark ? darkColors : lightColors;
}
