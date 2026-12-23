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
