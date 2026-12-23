import { LEDGE_BACK, LEDGE_EDGE } from './launchPad';
import type { ObstacleDef } from './levels';
import { clamp } from './math';
import { evaluatePiecewiseAt, type EvaluatedSegment } from './piecewise';

/**
 * Cuerpos sólidos del juego: los usan la escena y la simulación de los tests,
 * que así no pueden acabar jugando a cosas distintas.
 */
type Vec3 = [number, number, number];

/** Caja sólida: mitad de cada lado y centro respecto a su cuerpo. */
export interface BoxSpec {
  half: Vec3;
  at: Vec3;
}

export const BALL = { density: 1.2, linearDamping: 0.04, angularDamping: 0.06 };

export const LEDGE_DEPTH = 2.7;
export const START_LEDGE_WIDTH = LEDGE_BACK + LEDGE_EDGE;
/** La peana es más corta por delante, para poder tirar hacia abajo. */
export const START_LEDGE_CENTER = (LEDGE_EDGE - LEDGE_BACK) / 2;

export const START_LEDGE = {
  friction: 0.04,
  restitution: 0.05,
  boxes: [
    {
      half: [START_LEDGE_WIDTH / 2, 0.16, LEDGE_DEPTH / 2],
      at: [START_LEDGE_CENTER, -0.16, 0],
    },
    { half: [0.18, 1.5, LEDGE_DEPTH / 2], at: [-1.1, 1, 0] },
  ] satisfies BoxSpec[],
};

const GOAL_FRICTION = 0.65;

export const GOAL_LEDGE_BOXES: BoxSpec[] = [
  { half: [0.98, 0.16, LEDGE_DEPTH / 2], at: [0, -0.16, 0] },
  { half: [0.2, 1.5, LEDGE_DEPTH / 2], at: [1.12, 1, 0] },
];

export function getGoalFriction(friction: number): number {
  return Math.max(GOAL_FRICTION, friction);
}

export const RELIC_RADIUS = 0.55;

export const SAW_RADIUS = 0.78;
export const WALL_WIDTH = 1.2;
export const WALL_HEIGHT = 3;
export const WALL_DEPTH = 1.7;
export const BLADE_WIDTH = 2.5;
export const BLADE_THICKNESS = 0.2;
export const BLADE_HEIGHT = 0.95;
export const BLADE_TRAVEL = 2.8;

/** La columna cuelga hasta perderse de vista: no se pasa por encima. */
export const COLUMN_WIDTH = 1.2;
export const COLUMN_HEIGHT = 12;

export const COLUMN_BOX: BoxSpec = {
  half: [COLUMN_WIDTH / 2, COLUMN_HEIGHT / 2, WALL_DEPTH / 2],
  at: [0, COLUMN_HEIGHT / 2, 0],
};
export const WALL_BOX: BoxSpec = {
  half: [WALL_WIDTH / 2, WALL_HEIGHT / 2, WALL_DEPTH / 2],
  at: [0, -WALL_HEIGHT / 2, 0],
};
export const BLADE_BOX: BoxSpec = {
  half: [BLADE_THICKNESS / 2, BLADE_HEIGHT / 2, BLADE_WIDTH / 2],
  at: [0, BLADE_HEIGHT / 2, 0],
};

const SAW_PERIOD = 2.6;
const BLADE_PERIOD = 3.2;

/** 0 = arriba, 1 = abajo: pausa larga, caída rápida y subida lenta. */
function bladeDrop(time: number): number {
  const t = time % BLADE_PERIOD;
  if (t < 1.7) return 0;
  if (t < 1.9) return ((t - 1.7) / 0.2) ** 2;
  if (t < 2.3) return 1;
  return 1 - (t - 2.3) / 0.9;
}

/** Lo que baja la guillotina: muerde el puente en vez de atravesarlo. */
function getBladeTravel(
  obstacle: ObstacleDef,
  bridge: EvaluatedSegment[]
): number {
  const heights = [-0.5, 0, 0.5]
    .map((k) => evaluatePiecewiseAt(bridge, obstacle.x + k * BLADE_THICKNESS))
    .filter((y) => y !== null)
    .filter(Number.isFinite);
  if (heights.length === 0) return BLADE_TRAVEL;
  return clamp(obstacle.y - Math.max(...heights), 0, BLADE_TRAVEL);
}

export function isMovingTrap({ kind, travel }: ObstacleDef): boolean {
  return kind === 'guillotine' || (kind === 'sawblade' && Boolean(travel));
}

/** Altura de una trampa móvil a los `time` segundos. */
export function getTrapY(
  obstacle: ObstacleDef,
  time: number,
  bridge: EvaluatedSegment[]
): number {
  const { kind, y, travel = 0 } = obstacle;
  if (kind === 'guillotine') {
    return y - bladeDrop(time) * getBladeTravel(obstacle, bridge);
  }
  return y + travel * Math.sin((2 * Math.PI * time) / SAW_PERIOD);
}
