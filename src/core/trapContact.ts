import type { ObstacleDef } from './levels';
import { clamp } from './math';
import { evaluatePiecewiseAt, type EvaluatedSegment } from './piecewise';
import {
  BLADE_BOX,
  COLUMN_BOX,
  isMovingTrap,
  SAW_RADIUS,
  WALL_BOX,
  type BoxSpec,
} from './world';

export interface TrapPoint {
  x: number;
  y: number;
}

const BOXES: Partial<Record<ObstacleDef['kind'], BoxSpec>> = {
  'broken-wall': WALL_BOX,
  column: COLUMN_BOX,
  guillotine: BLADE_BOX,
};

/** Punto de la trampa, con su cuerpo en `trapY`, más cercano al orbe. */
export function getContactPoint(
  { kind, x }: ObstacleDef,
  trapY: number,
  ball: TrapPoint
): TrapPoint {
  const box = BOXES[kind];
  if (box) {
    const [halfX, halfY] = box.half;
    const centreX = x + box.at[0];
    const centreY = trapY + box.at[1];
    return {
      x: clamp(ball.x, centreX - halfX, centreX + halfX),
      y: clamp(ball.y, centreY - halfY, centreY + halfY),
    };
  }
  const dx = ball.x - x;
  const dy = ball.y - trapY;
  const distance = Math.hypot(dx, dy) || 1;
  const scale = Math.min(1, SAW_RADIUS / distance);
  return { x: x + dx * scale, y: trapY + dy * scale };
}

/** Por debajo de esto solo roza. */
const MIN_EXPOSED = 0.02;
export const CUT_SAMPLES = 25;
/** Aquí el tramo no corta la trampa. */
export const NO_CUT = -999;

/** Altura mínima y máxima de una trampa fija en x. */
function getSpan({ kind, x, y }: ObstacleDef, at: number): [number, number] {
  const box = BOXES[kind];
  if (box) {
    const centre = y + box.at[1];
    return [centre - box.half[1], centre + box.half[1]];
  }
  const half = Math.sqrt(Math.max(0, SAW_RADIUS ** 2 - (at - x) ** 2));
  return [y - half, y + half];
}

/**
 * Altura a la que el puente atraviesa una trampa, de izquierda a derecha, o
 * `NO_CUT`. Las que se mueven cruzan el tramo adrede y no cuentan.
 */
export function getCutHeights(
  obstacle: ObstacleDef,
  bridge: EvaluatedSegment[]
): { from: number; width: number; heights: number[] } {
  const half = BOXES[obstacle.kind]?.half[0] ?? SAW_RADIUS;
  const from = obstacle.x - half;
  const width = 2 * half;
  const heights = Array.from({ length: CUT_SAMPLES }, (_, i) => {
    if (isMovingTrap(obstacle)) return NO_CUT;
    const x = from + (width * i) / (CUT_SAMPLES - 1);
    const deck = evaluatePiecewiseAt(bridge, x);
    const [bottom, top] = getSpan(obstacle, x);
    if (deck === null || deck <= bottom) return NO_CUT;
    return top - deck > MIN_EXPOSED ? deck : NO_CUT;
  });
  return { from, width, heights };
}
