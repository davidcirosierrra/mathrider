import { describe, expect, it } from 'vitest';
import { MOBIUS_RADIUS } from './launchPad';
import { createSegmentsForLevel, evaluateSegments } from './piecewise';
import { applyZones, type ZoneDef } from './zones';

const bridge = (a: number) =>
  evaluateSegments(
    createSegmentsForLevel([-5, 5], 1, 0, [{ kind: 'line', a, y0: 0 }])
  );
const flat = bridge(0);
const boost: ZoneDef[] = [{ kind: 'boost', xStart: -1, xEnd: 1 }];
const sticky: ZoneDef[] = [{ kind: 'sticky', xStart: -1, xEnd: 1 }];
const resting = { x: 0, y: MOBIUS_RADIUS, vx: 5, vy: 0 };

describe('zones', () => {
  it('does nothing outside the zones', () => {
    expect(applyZones(undefined, flat, resting)).toBeNull();
    expect(applyZones(boost, flat, { ...resting, x: 3 })).toBeNull();
  });

  it('pushes along the bridge, only while touching it', () => {
    const pushed = applyZones(boost, flat, resting)!;
    expect(pushed.vx).toBeGreaterThan(5);
    expect(pushed.vy).toBeCloseTo(0, 5);
    expect(applyZones(boost, flat, { ...resting, y: 2 })).toBeNull();

    const a = 1;
    const y = 5 * a + MOBIUS_RADIUS * Math.SQRT2;
    const uphill = applyZones(boost, bridge(a), { x: 0, y, vx: 0, vy: 0 })!;
    expect(uphill.vx).toBeGreaterThan(0);
    expect(uphill.vy).toBeCloseTo(uphill.vx, 3);
  });

  it('lets go of the ball once it flies off the end of a ramp', () => {
    // Fase 7: rampa que acaba en x = -0.2 y, detrás, un tramo mucho más bajo
    const [ramp, valley] = createSegmentsForLevel([-4.6, 4.6], 2, 0, [
      { kind: 'parabola', a: 0.12, b: 1.01, y0: 1.1 },
      { kind: 'parabola', a: 0.12, b: -0.22, y0: 1.1 },
    ]);
    const jump = evaluateSegments([
      { ...ramp!, xEnd: -0.2, x0: -2.3 },
      { ...valley!, x0: 2.3 },
    ]);
    const zones: ZoneDef[] = [{ kind: 'boost', xStart: -3.8, xEnd: 0 }];
    const push = (x: number, y: number) =>
      applyZones(zones, jump, { x, y, vx: 5.7, vy: 6.3 });
    expect(push(-0.84, 3.88)).not.toBeNull();
    // En el aire, sobre la prolongación de la rampa
    expect(push(0.01, 4.92)).toBeNull();
    expect(push(0.53, 5.47)).toBeNull();
    expect(push(1.25, 6.16)).toBeNull();
  });

  it('stops pushing at the top speed', () => {
    expect(applyZones(boost, flat, { ...resting, vx: 20 })).toBeNull();
  });

  it('keeps the ball down on resin and slows it', () => {
    const held = applyZones(sticky, flat, { ...resting, vy: 3 })!;
    expect(held.vy).toBeCloseTo(0, 5);
    expect(held.vx).toBeLessThan(5);
    const caught = applyZones(sticky, flat, { ...resting, y: 0.8, vy: 3 })!;
    expect(caught.vy).toBeLessThan(0);
    expect(applyZones(sticky, flat, { ...resting, y: 1.5 })).toBeNull();
  });
});
