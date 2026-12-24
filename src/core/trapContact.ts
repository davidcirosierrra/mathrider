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

/** Lo que se marca de una columna, que sube sin fin. */
const COLUMN_EXPOSED = 1;
/** Por debajo de esto solo roza. */
const MIN_EXPOSED = 0.02;
const SAMPLES = 24;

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
 * Lo que asoma por encima del puente de una trampa que lo atraviesa, como
 * contornos cerrados. Las que se mueven cruzan el tramo adrede y no cuentan.
 */
export function getExposedOutlines(
  obstacle: ObstacleDef,
  bridge: EvaluatedSegment[]
): TrapPoint[][] {
  if (isMovingTrap(obstacle)) return [];
  const half = BOXES[obstacle.kind]?.half[0] ?? SAW_RADIUS;
  const limit = obstacle.kind === 'column' ? COLUMN_EXPOSED : Infinity;
  const outlines: TrapPoint[][] = [];
  let run: { x: number; low: number; high: number }[] = [];
  const close = () => {
    if (run.length > 1) {
      outlines.push([
        ...run.map(({ x, low }) => ({ x, y: low })),
        ...run.map(({ x, high }) => ({ x, y: high })).reverse(),
      ]);
    }
    run = [];
  };

  for (let i = 0; i <= SAMPLES; i++) {
    const x = obstacle.x + half * ((2 * i) / SAMPLES - 1);
    const deck = evaluatePiecewiseAt(bridge, x);
    const [bottom, top] = getSpan(obstacle, x);
    const isPierced =
      deck !== null && deck > bottom && top - deck > MIN_EXPOSED;
    if (isPierced) {
      run.push({ x, low: deck, high: Math.min(top, deck + limit) });
    } else close();
  }
  close();
  return outlines;
}
