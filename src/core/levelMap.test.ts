import { describe, expect, it } from 'vitest';
import { layoutLevelMap } from './levelMap';

const phone = { width: 844, height: 250, insetLeft: 40, insetRight: 0 };

describe('layoutLevelMap', () => {
  it('fits the ten levels on a phone without scrolling', () => {
    const { width, points } = layoutLevelMap(10, phone);
    expect(width).toBeCloseTo(phone.width);
    expect(points).toHaveLength(10);
    for (const { x, y } of points) {
      expect(x).toBeGreaterThan(phone.insetLeft);
      expect(x).toBeLessThan(phone.width);
      expect(y).toBeGreaterThan(0);
      expect(y).toBeLessThan(phone.height);
    }
  });

  it('grows sideways instead of squeezing the levels', () => {
    const { width, points } = layoutLevelMap(30, phone);
    expect(width).toBeGreaterThan(phone.width);
    expect(points[1]!.x - points[0]!.x).toBeGreaterThanOrEqual(48);
    expect(points.at(-1)!.x).toBeLessThan(width);
  });

  it('puts each pair of levels at the same height', () => {
    const { points } = layoutLevelMap(4, phone);
    expect(points[0]!.y).toBeCloseTo(points[1]!.y);
    expect(points[2]!.y).toBeCloseTo(points[3]!.y);
    expect(points[0]!.y).toBeLessThan(points[2]!.y);
  });

  it('measures how far along the curve each level is', () => {
    const { points } = layoutLevelMap(10, phone);
    const distances = points.map(({ distance }) => distance);
    expect(distances).toEqual([...distances].sort((a, b) => a - b));
    expect(distances[0]).toBeGreaterThan(0);
    expect(distances.at(-1)).toBeLessThan(1);
  });

  it('copes with a single level', () => {
    expect(layoutLevelMap(1, phone).points).toHaveLength(1);
  });
});
