import type { LevelDef } from './levels';
import type { EvaluatedSegment } from './piecewise';

export const MOBIUS_RADIUS = 0.59;
/** Lo que sobresale la peana por delante del centro de Möbius: a -20° no la roza. */
export const LEDGE_EDGE = 0.05;
export const LEDGE_BACK = 0.98;

const LAUNCH_OFFSET = 0.78;
const LAUNCH_HEIGHT = MOBIUS_RADIUS + 0.06;
/** Holgura entre Möbius y el puente cuando este sube por delante. */
const CLEARANCE = 0.03;

export function getLaunchX(level: LevelDef): number {
  return level.domain[0] - LAUNCH_OFFSET;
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
      level.startY +
      LAUNCH_HEIGHT -
      Math.sqrt(Math.max(0, reach * reach - dx * dx));
    if (y !== null && y > underside + 1e-6) {
      return Math.min(front, x + (front - xStart) / steps);
    }
  }
  return xStart;
}
