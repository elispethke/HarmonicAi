import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = '@harmoniqai/theme';

interface ThemeStore {
  isDark: boolean;
  hydrated: boolean;
  toggle: () => void;
  setDark: (dark: boolean) => void;
  hydrate: () => Promise<void>;
}

export const useThemeStore = create<ThemeStore>((set, get) => ({
  isDark: true,   // dark is the primary/default theme
  hydrated: false,

  toggle: () => {
    const next = !get().isDark;
    set({ isDark: next });
    AsyncStorage.setItem(STORAGE_KEY, next ? 'dark' : 'light').catch(() => null);
  },

  setDark: (dark: boolean) => {
    set({ isDark: dark });
    AsyncStorage.setItem(STORAGE_KEY, dark ? 'dark' : 'light').catch(() => null);
  },

  hydrate: async () => {
    try {
      const stored = await AsyncStorage.getItem(STORAGE_KEY);
      if (stored === 'light') {
        set({ isDark: false, hydrated: true });
      } else {
        // Default to dark
        set({ isDark: true, hydrated: true });
      }
    } catch {
      set({ hydrated: true });
    }
  },
}));
