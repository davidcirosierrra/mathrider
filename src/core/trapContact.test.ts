import { describe, expect, it } from 'vitest';
import type { ObstacleDef } from './levels';
import { createSegmentsForLevel, evaluateSegments } from './piecewise';
import { getContactPoint, getExposedOutlines } from './trapContact';

const bridge = (y0: number, a = 0) =>
  // y0 es la altura en x = 0; el tramo empieza en -5
  evaluateSegments(
    createSegmentsForLevel([-5, 5], 1, y0, [{ a, y0: y0 - 5 * a }])
  );
const wall: ObstacleDef = { kind: 'broken-wall', x: 0, y: 2 };

describe('trap contact', () => {
  it('finds where the ball touches each trap', () => {
    expect(getContactPoint(wall, 2, { x: -1, y: 1.5 })).toEqual({
      x: -0.6,
      y: 1.5,
    });
    expect(getContactPoint(wall, 2, { x: 0.2, y: 2.5 })).toEqual({
      x: 0.2,
      y: 2,
    });
    const saw: ObstacleDef = { kind: 'sawblade', x: 0, y: 5 };
    // Una sierra que se mueve: cuenta dónde está al chocar
    const point = getContactPoint(saw, 3, { x: 0, y: 1 });
    expect(point.x).toBeCloseTo(0);
    expect(point.y).toBeCloseTo(3 - 0.78);
  });

  it('marks only what sticks out above the bridge', () => {
    expect(getExposedOutlines(wall, bridge(2.1))).toEqual([]);
    const [outline, ...others] = getExposedOutlines(wall, bridge(1.7));
    expect(others).toEqual([]);
    expect(Math.min(...outline!.map((p) => p.y))).toBeCloseTo(1.7);
    expect(Math.max(...outline!.map((p) => p.y))).toBeCloseTo(2);
    // En cuesta solo asoma un lado
    const [corner] = getExposedOutlines(wall, bridge(2, 0.5));
    expect(Math.max(...corner!.map((p) => p.x))).toBeLessThan(0);
  });

  it('ignores traps clear of the bridge or crossing it on purpose', () => {
    const column: ObstacleDef = { kind: 'column', x: 0, y: 3 };
    expect(getExposedOutlines(column, bridge(2))).toEqual([]);
    expect(getExposedOutlines(column, bridge(3.2))).toHaveLength(1);
    // El puente pasa por debajo del muro
    expect(getExposedOutlines(wall, bridge(-2))).toEqual([]);
    const moving: ObstacleDef = { kind: 'sawblade', x: 0, y: 2, travel: 1 };
    expect(getExposedOutlines(moving, bridge(2))).toEqual([]);
  });
});
