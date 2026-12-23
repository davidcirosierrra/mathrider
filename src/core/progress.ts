import type { LevelDef } from './levels';

/** Lo mejor conseguido en una fase; puede venir de tiros distintos. */
export interface LevelRecord {
  time: number;
  stars: number;
  score: number;
}

/** Fases superadas, por id. */
export type Progress = Record<string, LevelRecord>;

const BASE_SCORE = 1000;
const PAR_SECONDS = 15;
const POINTS_PER_SECOND = 50;
const POINTS_PER_RELIC = 250;

export function scoreRun(time: number, relics: number): number {
  const speedBonus = Math.max(
    0,
    Math.round((PAR_SECONDS - time) * POINTS_PER_SECOND)
  );
  return BASE_SCORE + speedBonus + relics * POINTS_PER_RELIC;
}

export function starsFor(relics: number, totalRelics: number): number {
  if (totalRelics > 0 && relics >= totalRelics) return 3;
  return relics > 0 ? 2 : 1;
}

export function mergeRecord(
  previous: LevelRecord | undefined,
  run: LevelRecord
): LevelRecord {
  if (!previous) return run;
  return {
    time: Math.min(previous.time, run.time),
    stars: Math.max(previous.stars, run.stars),
    score: Math.max(previous.score, run.score),
  };
}

/** Índice de la primera fase sin superar, si queda alguna. */
export function findPendingLevel(
  progress: Progress,
  levels: LevelDef[]
): number | undefined {
  const index = levels.findIndex(({ id }) => !(id in progress));
  return index === -1 ? undefined : index;
}

export function getTotalScore(progress: Progress): number {
  return Object.values(progress).reduce((sum, { score }) => sum + score, 0);
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isPositive = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value > 0;

/** Lee lo guardado descartando lo que no tenga sentido. */
export function parseProgress(saved: unknown): Progress {
  if (!isRecord(saved)) return {};
  const progress: Progress = {};
  for (const [id, entry] of Object.entries(saved)) {
    if (!isRecord(entry)) continue;
    const { time, stars, score } = entry;
    if (isPositive(time) && isPositive(stars) && isPositive(score)) {
      progress[id] = { time, stars, score };
    }
  }
  return progress;
}

/**
 * Pasa del formato v1 (tres diccionarios, sin puntos). Las reliquias salen de
 * las estrellas; con dos estrellas no se sabe cuántas fueron y se cuenta una.
 */
export function migrateProgressV1(
  saved: unknown,
  levels: LevelDef[]
): Progress {
  if (!isRecord(saved)) return {};
  const { bestRecords, completedLevels, bestStars } = saved;
  if (!isRecord(completedLevels)) return {};
  const progress: Progress = {};
  for (const { id, collectibles } of levels) {
    const time = isRecord(bestRecords) ? bestRecords[id] : undefined;
    if (completedLevels[id] !== true || !isPositive(time)) continue;
    const savedStars = isRecord(bestStars) ? bestStars[id] : undefined;
    const stars = isPositive(savedStars) ? Math.min(3, savedStars) : 1;
    const relics = stars === 3 ? collectibles.length : stars - 1;
    progress[id] = { time, stars, score: scoreRun(time, relics) };
  }
  return progress;
}
