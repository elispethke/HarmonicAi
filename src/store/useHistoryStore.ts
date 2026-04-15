import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { MusicAnalysis } from '@/features/analysis/types';

const STORAGE_KEY = '@harmoniqai/history';

interface HistoryStore {
  analyses: MusicAnalysis[];
  hydrated: boolean;

  addAnalysis: (analysis: MusicAnalysis, limit: number) => void;
  removeAnalysis: (id: string) => void;
  clearHistory: () => void;
  hydrate: () => Promise<void>;
}

async function persist(analyses: MusicAnalysis[]) {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(analyses));
  } catch {
    // Storage write failure is non-critical
  }
}

export const useHistoryStore = create<HistoryStore>((set, get) => ({
  analyses: [],
  hydrated: false,

  addAnalysis: (analysis, limit) => {
    const current = get().analyses;
    let next = [analysis, ...current];
    // Apply plan-based limit (limit -1 = unlimited)
    if (limit > 0) {
      next = next.slice(0, limit);
    }
    set({ analyses: next });
    persist(next);
  },

  removeAnalysis: (id) => {
    const next = get().analyses.filter((a) => a.id !== id);
    set({ analyses: next });
    persist(next);
  },

  clearHistory: () => {
    set({ analyses: [] });
    AsyncStorage.removeItem(STORAGE_KEY).catch(() => null);
  },

  hydrate: async () => {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as MusicAnalysis[];
        set({ analyses: parsed, hydrated: true });
      } else {
        set({ hydrated: true });
      }
    } catch {
      set({ hydrated: true });
    }
  },
}));
