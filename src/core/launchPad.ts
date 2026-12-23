import type { LevelDef } from './levels';
import type { EvaluatedSegment } from './piecewise';

export const MOBIUS_RADIUS = 0.59;
/** Lo que sobresale la peana por delante del centro de Möbius: a -20° no la roza. */
export const LEDGE_EDGE = 0.05;
export const LEDGE_BACK = 0.98;

const LAUNCH_OFFSET = 0.78;
/** Del suelo de la peana al centro de Möbius en reposo. */
const LAUNCH_HEIGHT = MOBIUS_RADIUS + 0.06;
/** Holgura entre Möbius y el puente cuando este sube por delante. */
const CLEARANCE = 0.03;

/** La pesa cuelga del extremo de la peana que no tapa el puente. */
const WEIGHT_OFFSET = -0.68;
/** Hueco entre Möbius en reposo y el aro del rebote. */
const RING_GAP = 0.2;

export function getWeightAnchor(level: LevelDef): { x: number; y: number } {
  return { x: getLaunchX(level) + WEIGHT_OFFSET, y: level.startY - 0.28 };
}

/** Altura del aro con el rebote a cero: justo encima de Möbius. */
export function getRingBase(level: LevelDef): number {
  return getLaunchY(level) + MOBIUS_RADIUS + RING_GAP;
}

export function getLaunchX(level: LevelDef): number {
  return level.domain[0] - LAUNCH_OFFSET;
}

/** Altura del centro de Möbius antes de lanzarlo. */
export function getLaunchY(level: LevelDef): number {
  return level.startY + LAUNCH_HEIGHT;
}

export function getGoalX(level: LevelDef): number {
  return level.domain[1] + LAUNCH_OFFSET;
}

/** El puente llega hasta el borde de la peana, algo antes del origen de la fase. */
export function getBridgeDomain(level: LevelDef): [number, number] {
  return [+(getLaunchX(level) + LEDGE_EDGE).toFixed(2), level.domain[1]];
}

/**
 * Dónde empieza a construirse un tramo. Si sube tanto que atravesaría a Möbius
 * en la salida, se recorta el trozo que choca.
 */
export function getSolidStart(item: EvaluatedSegment, level: LevelDef): number {
  const { xStart, xEnd, kind } = item.segment;
  const launchX = getLaunchX(level);
  const reach = MOBIUS_RADIUS + CLEARANCE;
  const front = Math.min(xEnd, launchX + reach);
  if (kind === 'gap' || xStart >= front) return xStart;

  const steps = 40;
  for (let i = steps; i >= 0; i--) {
    const x = xStart + ((front - xStart) * i) / steps;
    const y = item.evaluate(x);
    const dx = x - launchX;
    const underside =
      getLaunchY(level) - Math.sqrt(Math.max(0, reach * reach - dx * dx));
    if (y !== null && y > underside + 1e-6) {
      return Math.min(front, x + (front - xStart) / steps);
    }
  }
  return xStart;
}
