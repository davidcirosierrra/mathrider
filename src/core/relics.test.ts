import { describe, expect, it } from 'vitest';
import { getLaunchX, MOBIUS_RADIUS } from './launchPad';
import { LEVELS } from './levels';
import { getRelicZone, touchesRelic } from './relics';

const euler = LEVELS.find(({ id }) => id === 'sine-2')!;

describe('zona de recogida', () => {
  it('se alarga con el texto', () => {
    const [short, medium, long] = [0, 1, 2].map(
      (i) => getRelicZone(euler, i).halfWidth
    );
    expect(short).toBeLessThan(medium!);
    expect(medium).toBeLessThan(long!);
  });

  it('cubre la hoja entera y nada más', () => {
    const [x, y] = euler.collectibles[2]!;
    const { halfWidth, halfHeight } = getRelicZone(euler, 2);
    const isTouched = (dx: number, dy: number) =>
      touchesRelic(euler, 2, x + dx, y + dy);
    expect(isTouched(halfWidth, 0)).toBe(true);
    expect(isTouched(-halfWidth, halfHeight)).toBe(true);
    expect(isTouched(halfWidth + MOBIUS_RADIUS + 0.01, 0)).toBe(false);
    expect(isTouched(0, halfHeight + MOBIUS_RADIUS + 0.01)).toBe(false);
  });

  it.each(LEVELS)('en la fase $number caben los fragmentos', (level) => {
    const edges = level.collectibles.map(([x], i) => {
      const { halfWidth } = getRelicZone(level, i);
      return [x - halfWidth, x + halfWidth] as const;
    });
    // El primero no se puede coger sin lanzar
    expect(edges[0]![0]).toBeGreaterThan(getLaunchX(level) + MOBIUS_RADIUS);
    edges
      .slice(1)
      .forEach(([left], i) => expect(left).toBeGreaterThan(edges[i]![1]));
  });
});
