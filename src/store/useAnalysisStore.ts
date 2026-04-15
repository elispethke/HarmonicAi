import { create } from 'zustand';
import { MusicAnalysis } from '@/features/analysis/types';

interface AnalysisStore {
  current: MusicAnalysis | null;
  setCurrent: (analysis: MusicAnalysis | null) => void;
  clear: () => void;
}

export const useAnalysisStore = create<AnalysisStore>((set) => ({
  current: null,
  setCurrent: (analysis) => set({ current: analysis }),
  clear: () => set({ current: null }),
}));
