import { describe, expect, it } from 'vitest';
import {
  getBridgeDomain,
  getLaunchX,
  getSolidStart,
  LEDGE_EDGE,
  MOBIUS_RADIUS,
} from './launchPad';
import { LEVELS } from './levels';
import { MAX_LAUNCH_ANGLE } from './physicsControls';
import { buildEvaluatedSegments, createSegmentsForLevel } from './piecewise';

describe('launch pad', () => {
  const level = LEVELS[0]!;
  const [xStart, xEnd] = getBridgeDomain(level);
  const startOf = (a: number, y0: number) => {
    const [seg] = createSegmentsForLevel([xStart, xEnd], 1, 2, [
      { kind: 'line', a, y0 },
    ]);
    return getSolidStart(buildEvaluatedSegments([seg!])[0]!, level);
  };

  it('leaves the steepest downward shot clear of the ledge', () => {
    // Distancia del canto de la peana a la trayectoria del centro
    const distance =
      (MOBIUS_RADIUS + 0.06) * Math.cos(MAX_LAUNCH_ANGLE) -
      LEDGE_EDGE * Math.sin(MAX_LAUNCH_ANGLE);
    expect(distance).toBeGreaterThan(MOBIUS_RADIUS);
  });

  it('reaches the ledge while the bridge is level with it or lower', () => {
    expect(xStart).toBeCloseTo(getLaunchX(level) + LEDGE_EDGE, 5);
    expect(startOf(0, level.startY)).toBe(xStart);
    expect(startOf(-0.5, level.startY - 1)).toBe(xStart);
  });

  it('trims the part that would go through Möbius', () => {
    const front = getLaunchX(level) + MOBIUS_RADIUS;
    expect(startOf(0, level.startY + 1)).toBeGreaterThan(front);
    const partial = startOf(0, level.startY + 0.2);
    expect(partial).toBeGreaterThan(xStart);
    expect(partial).toBeLessThan(front);
  });
});
