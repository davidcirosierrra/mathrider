import { LEVELS } from './levels';
import { mergeRecord, parseProgress, type Progress } from './progress';

const APP = 'mathrider';

/** Copia del progreso, para guardarla fuera del navegador. */
export function createBackup(progress: Progress): string {
  return JSON.stringify({ app: APP, version: 1, progress });
}

/** Null si el archivo no es una copia del juego o no trae nada. */
export function readBackup(text: string): Progress | null {
  try {
    const data = JSON.parse(text) as { app?: unknown; progress?: unknown };
    if (data?.app !== APP) return null;
    const progress = parseProgress(data.progress);
    const known = Object.entries(progress).filter(([id]) =>
      LEVELS.some((level) => level.id === id)
    );
    return known.length > 0 ? Object.fromEntries(known) : null;
  } catch {
    return null;
  }
}

/** Junta dos progresos quedándose con lo mejor de cada fase. */
export function mergeProgress(current: Progress, added: Progress): Progress {
  const merged = { ...current };
  for (const [id, record] of Object.entries(added)) {
    merged[id] = mergeRecord(merged[id], record);
  }
  return merged;
}
