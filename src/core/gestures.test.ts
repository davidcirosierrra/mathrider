import { describe, expect, it } from 'vitest';
import {
  distanceToPolyline,
  lockDrag,
  lockTwoFinger,
  pinchRange,
  rotateShape,
} from './gestures';
import { createSegmentsForLevel, type SegmentKind } from './piecewise';

const segment = (kind: SegmentKind, a: number) =>
  createSegmentsForLevel([-4, 4], 1, 2, [{ kind, a }])[0]!;

describe('segment gestures', () => {
  it('locks a drag to its dominant axis once it leaves the slop', () => {
    expect(lockDrag(3, 3, 8)).toBeNull();
    expect(lockDrag(4, -12, 8)).toBe('height');
    expect(lockDrag(-12, 4, 8)).toBe('edge');
  });

  it('tells pinching from rotating', () => {
    expect(lockTwoFinger(200, 206, 0.02)).toBeNull();
    expect(lockTwoFinger(200, 240, 0.05)).toBe('pinch');
    expect(lockTwoFinger(200, 204, 0.3)).toBe('rotate');
  });

  it('follows the finger angle on lines and flips waves through zero', () => {
    expect(rotateShape(segment('line', 0), Math.PI / 6)).toBeCloseTo(0.58, 2);
    expect(rotateShape(segment('line', 0), Math.PI)).toBe(1.2);
    expect(rotateShape(segment('sin', 0.5), -0.8)).toBeLessThan(0);
    expect(rotateShape(segment('gap', 0), 1)).toBeNull();
    expect(rotateShape(segment('custom', 0), 1)).toBeNull();
  });

  it('pinches around the centre and respects the minimum width', () => {
    expect(pinchRange(segment('line', 0), -2)).toEqual([-3, 3]);
    expect(pinchRange(segment('line', 0), -50)).toEqual([-0.4, 0.4]);
  });

  it('measures how far a touch is from a curve', () => {
    const hit = distanceToPolyline({ x: 5, y: 3 }, [
      { x: 0, y: 0 },
      { x: 10, y: 0 },
    ]);
    expect(hit).toEqual({ distance: 3, t: 0.5 });
  });
});
