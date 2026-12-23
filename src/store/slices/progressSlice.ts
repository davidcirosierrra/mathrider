import { LEVELS } from '../../core/levels';
import {
  migrateProgressV1,
  parseProgress,
  type Progress,
} from '../../core/progress';
import { readStored, writeStored } from '../storage';

const STORAGE_KEY = 'mathrider_progress_v2';
/** Se lee para migrar y no se borra, por si hubiera que volver atrás. */
const STORAGE_KEY_V1 = 'mathrider_progress_v1';

export interface ProgressSlice {
  progress: Progress;
}

export function loadProgress(): Progress {
  const saved = readStored(STORAGE_KEY);
  return saved === null
    ? migrateProgressV1(readStored(STORAGE_KEY_V1), LEVELS)
    : parseProgress(saved);
}

export function saveProgress(progress: Progress): void {
  writeStored(STORAGE_KEY, progress);
}

export const createProgressSlice = (): ProgressSlice => ({
  progress: loadProgress(),
});
