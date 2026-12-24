import type { LevelDef } from './levels';
import type { RunPhysics } from './physicsControls';
import { SEGMENT_META, type SegmentDef } from './piecewise';

/** Lo mejor conseguido en una fase; puede venir de tiros distintos. */
export interface LevelRecord {
  time: number;
  stars: number;
  score: number;
  /** Puente del tiro con más puntos, para el final del juego. */
  bridge: SegmentDef[];
  /** El tiro, la gravedad y el rebote de esa jugada; falta en los récords de antes de guardarlo. */
  launch?: RunPhysics;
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
  // Puente y tiro van siempre juntos: por separado no contarían nada
  const { bridge, launch } =
    run.score > previous.score || !previous.launch ? run : previous;
  return {
    time: Math.min(previous.time, run.time),
    stars: Math.max(previous.stars, run.stars),
    score: Math.max(previous.score, run.score),
    bridge,
    launch,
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

const isFiniteNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value);

const isPositive = (value: unknown): value is number =>
  isFiniteNumber(value) && value > 0;

const NUMBERS = ['xStart', 'xEnd', 'x0', 'a', 'b', 'y0', 'exprX0'] as const;

const isSegment = (value: unknown): value is SegmentDef =>
  isRecord(value) &&
  typeof value.id === 'string' &&
  typeof value.kind === 'string' &&
  value.kind in SEGMENT_META &&
  typeof value.customExpr === 'string' &&
  NUMBERS.every((key) => Number.isFinite(value[key]));

/** Un puente a medias no se puede dibujar: o entero o nada. */
function parseBridge(value: unknown): SegmentDef[] {
  return Array.isArray(value) && value.every(isSegment) ? value : [];
}

function parseLaunch(value: unknown): RunPhysics | undefined {
  if (!isRecord(value)) return undefined;
  const { speed, angle, gravity, restitution } = value;
  if (!isPositive(speed) || !isPositive(gravity)) return undefined;
  // Estos sí pueden ser cero: tiro horizontal y sin rebote
  if (!isFiniteNumber(angle) || !isFiniteNumber(restitution)) return undefined;
  return { speed, angle, gravity, restitution };
}

/** Lee lo guardado descartando lo que no tenga sentido. */
export function parseProgress(saved: unknown): Progress {
  if (!isRecord(saved)) return {};
  const progress: Progress = {};
  for (const [id, entry] of Object.entries(saved)) {
    if (!isRecord(entry)) continue;
    const { time, stars, score } = entry;
    if (isPositive(time) && isPositive(stars) && isPositive(score)) {
      progress[id] = {
        time,
        stars,
        score,
        bridge: parseBridge(entry.bridge),
        launch: parseLaunch(entry.launch),
      };
    }
  }
  return progress;
}
