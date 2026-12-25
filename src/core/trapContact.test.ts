import { describe, expect, it } from 'vitest';
import type { ObstacleDef } from './levels';
import { createSegmentsForLevel, evaluateSegments } from './piecewise';
import { getContactPoint, getCutHeights, NO_CUT } from './trapContact';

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

  const cuts = (obstacle: ObstacleDef, deck: ReturnType<typeof bridge>) =>
    getCutHeights(obstacle, deck).heights;
  const isClear = (heights: number[]) => heights.every((y) => y === NO_CUT);

  it('finds where the bridge cuts through a trap', () => {
    expect(isClear(cuts(wall, bridge(2.1)))).toBe(true);
    for (const y of cuts(wall, bridge(1.7))) expect(y).toBeCloseTo(1.7);
    // En cuesta solo asoma un lado
    const slope = cuts(wall, bridge(2, 0.5));
    expect(slope[0]).toBeCloseTo(1.7);
    expect(slope.at(-1)).toBe(NO_CUT);
  });

  it('ignores traps clear of the bridge or crossing it on purpose', () => {
    const column: ObstacleDef = { kind: 'column', x: 0, y: 3 };
    expect(isClear(cuts(column, bridge(2)))).toBe(true);
    expect(cuts(column, bridge(3.2))).not.toContain(NO_CUT);
    // El puente pasa por debajo del muro
    expect(isClear(cuts(wall, bridge(-2)))).toBe(true);
    const moving: ObstacleDef = { kind: 'sawblade', x: 0, y: 2, travel: 1 };
    expect(isClear(cuts(moving, bridge(2)))).toBe(true);
    expect(isClear(cuts(wall, []))).toBe(true);
  });
});
