import { describe, expect, it } from 'vitest';
import { MOBIUS_RADIUS } from './launchPad';
import { LEVELS } from './levels';
import { getRelicZone, touchesRelic } from './relics';
import { RELIC_RADIUS } from './world';

const euler = LEVELS.find(({ id }) => id === 'sine-2')!;

describe('zona de recogida', () => {
  it('se alarga con el texto', () => {
    const [short, medium, long] = [0, 1, 2].map(
      (i) => getRelicZone(euler, i).halfLength
    );
    expect(short).toBeLessThan(medium!);
    expect(medium).toBeLessThan(long!);
  });

  it('coge la última letra de un trozo largo, pero no de más lejos', () => {
    const [x, y] = euler.collectibles[2]!;
    const { halfLength } = getRelicZone(euler, 2);
    const reach = halfLength + RELIC_RADIUS;
    expect(touchesRelic(euler, 2, x + reach, y)).toBe(true);
    expect(touchesRelic(euler, 2, x - reach, y)).toBe(true);
    expect(touchesRelic(euler, 2, x + reach + MOBIUS_RADIUS + 0.01, y)).toBe(
      false
    );
    // De alto no crece: por encima de las letras se pasa sin cogerlo
    expect(
      touchesRelic(euler, 2, x, y + RELIC_RADIUS + MOBIUS_RADIUS + 0.01)
    ).toBe(false);
  });

  it.each(LEVELS)('en la fase $number no se pisan dos trozos', (level) => {
    level.collectibles.slice(1).forEach(([x], i) => {
      const gap = x - level.collectibles[i]![0];
      const [left, right] = [
        getRelicZone(level, i),
        getRelicZone(level, i + 1),
      ];
      expect(gap).toBeGreaterThan(
        left.halfLength + right.halfLength + 2 * RELIC_RADIUS
      );
    });
  });
});
