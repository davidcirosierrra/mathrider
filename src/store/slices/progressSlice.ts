import type { StateCreator } from 'zustand';
import { parseProgress, type Progress } from '../../core/progress';
import type { GameState } from '../gameStore';
import { readStored, writeStored } from '../storage';

/**
 * Las fases se rehicieron con la v3: los récords de antes (v1 y v2) son de
 * otras fases y no se leen. Siguen guardados, sin tocar.
 */
const STORAGE_KEY = 'mathrider_progress_v3';

export interface ProgressSlice {
  progress: Progress;
  /** Olvida fases y récords. No se puede deshacer. */
  clearProgress: () => void;
}

export function saveProgress(progress: Progress): void {
  writeStored(STORAGE_KEY, progress);
}

export const createProgressSlice: StateCreator<
  GameState,
  [],
  [],
  ProgressSlice
> = (set) => ({
  progress: parseProgress(readStored(STORAGE_KEY)),
  clearProgress: () => {
    set({ progress: {} });
    saveProgress({});
  },
});
