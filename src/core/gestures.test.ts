import { describe, expect, it } from 'vitest';
import {
  distanceToPolyline,
  fingerAngle,
  lockDrag,
  lockTwoFinger,
  pinchRange,
  rotateShape,
  segmentZone,
  slideParam,
  stretchShape,
  wrapAngle,
  type Point,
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

  it('keeps a grabbable zone at each end and shifts from the centre', () => {
    expect(segmentZone(50, 0, 240)).toBe('xStart');
    expect(segmentZone(120, 0, 240)).toBe('centre');
    expect(segmentZone(190, 0, 240)).toBe('xEnd');
    // Tramo corto: el extremo no baja de 28 px
    expect(segmentZone(27, 0, 90)).toBe('xStart');
    expect(segmentZone(45, 0, 90)).toBe('centre');
  });

  it('tells the two-finger gestures apart', () => {
    const side: [Point, Point] = [
      { x: 0, y: 0 },
      { x: 80, y: 0 },
    ];
    const stacked: [Point, Point] = [
      { x: 0, y: 0 },
      { x: 0, y: 80 },
    ];
    const move = (
      [a, b]: [Point, Point],
      da: [number, number],
      db: [number, number]
    ) => {
      const now: [Point, Point] = [
        { x: a.x + da[0], y: a.y + da[1] },
        { x: b.x + db[0], y: b.y + db[1] },
      ];
      const turn = wrapAngle(fingerAngle(...now) - fingerAngle(a, b));
      return lockTwoFinger([a, b], now, turn);
    };

    expect(move(side, [2, 2], [3, 3])).toBeNull();
    for (const fingers of [side, stacked]) {
      expect(move(fingers, [0, -20], [2, -16])).toBe('shape');
      expect(move(fingers, [20, 0], [16, 2])).toBe('second');
    }
    expect(move(side, [-15, 0], [15, 0])).toBe('pinch');
    expect(move(stacked, [0, -15], [0, 15])).toBe('stretch');
    expect(move(side, [0, 15], [0, -15])).toBe('rotate');
    // Un dedo quieto y el otro subiendo es un giro
    expect(move(side, [0, 0], [0, -30])).toBe('rotate');
  });

  it('slides parameters across their range and through zero', () => {
    expect(slideParam(segment('sin', 0.5), 'a', 24)).toBe(1.5);
    expect(slideParam(segment('sin', 0.5), 'a', -48)).toBe(-1.5);
    expect(slideParam(segment('line', 0), 'a', 999)).toBe(1.2);
    expect(slideParam(segment('line', 0), 'b', 40)).toBeNull();
    expect(slideParam(segment('gap', 0), 'a', 40)).toBeNull();
  });

  it('stretches the shape without flipping it', () => {
    expect(stretchShape(segment('sin', 0.5), 48)).toBe(1.5);
    expect(stretchShape(segment('sin', -0.5), 48)).toBe(-1.5);
    expect(stretchShape(segment('sin', 0.5), -999)).toBe(0);
    expect(stretchShape(segment('custom', 0), 48)).toBeNull();
  });

  it('follows the finger angle on lines and flips waves through zero', () => {
    expect(rotateShape(segment('line', 0), Math.PI / 6)).toBeCloseTo(0.58, 2);
    expect(rotateShape(segment('line', 0), Math.PI)).toBe(1.2);
    // La parábola se inclina, como la recta
    const flat = { ...segment('parabola', 0.1), b: 0 };
    expect(rotateShape(flat, Math.PI / 6)).toBeCloseTo(0.58, 2);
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
