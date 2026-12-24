import type { Progress } from '../../core/progress';
import { DEMO_PROGRESS } from '../demoProgress';
import { writeStored } from '../storage';

/**
 * Las fases se rehicieron con la v3: los récords de antes (v1 y v2) son de
 * otras fases y no se leen. Siguen guardados, sin tocar.
 */
const STORAGE_KEY = 'mathrider_progress_v3';

export interface ProgressSlice {
  progress: Progress;
}

export function saveProgress(progress: Progress): void {
  writeStored(STORAGE_KEY, progress);
}

export const createProgressSlice = (): ProgressSlice => ({
  progress: DEMO_PROGRESS,
});
