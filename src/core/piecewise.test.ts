import { describe, expect, it } from 'vitest';
import {
  buildEvaluatedSegments,
  createSegmentsForLevel,
  evaluatePiecewiseAt,
  getFirstSegmentError,
} from './piecewise';

describe('piecewise math engine', () => {
  it('evaluates each segment independently in Y and supports X gaps between segments', () => {
    const segs = createSegmentsForLevel([-6, 6], 2, 2.0, [
      { kind: 'line', a: 0, y0: 1.0 },
      { kind: 'line', a: 0, y0: 2.5 },
    ]);
    // Open an explicit X gap between segment 1 and segment 2
    segs[0]!.xEnd = -1.0;
    segs[1]!.xStart = 1.0;

    const evaluated = buildEvaluatedSegments(segs);
    expect(evaluatePiecewiseAt(evaluated, -3)).toBeCloseTo(1.0, 4);
    expect(evaluatePiecewiseAt(evaluated, 0)).toBeNull();
    expect(evaluatePiecewiseAt(evaluated, 3)).toBeCloseTo(2.5, 4);
  });

  it('returns null inside a gap segment and allows independent height on the next segment', () => {
    const segs = createSegmentsForLevel([-6, 6], 3, 2.0, [
      { kind: 'line', a: 0, y0: 1.5 },
      { kind: 'gap' },
      { kind: 'line', a: 0, y0: 0.5 },
    ]);
    const evaluated = buildEvaluatedSegments(segs);
    expect(evaluatePiecewiseAt(evaluated, 0)).toBeNull();
    expect(evaluated[2]!.needsAnchorSlider).toBe(true);
    expect(evaluatePiecewiseAt(evaluated, 4)).toBeCloseTo(0.5, 4);
  });

  it('validates custom expressions without overwriting them', () => {
    const segs = createSegmentsForLevel([-6, 6], 2, 2.0, [
      { kind: 'custom', customExpr: 'x^2 * 0.1', y0: 1.5 },
      { kind: 'custom', customExpr: 'sin(' },
    ]);
    const evaluated = buildEvaluatedSegments(segs);
    expect(evaluatePiecewiseAt(evaluated, -2)).toBeCloseTo(1.9, 4);
    expect(segs[0]!.customExpr).toBe('x^2 * 0.1');
    expect(getFirstSegmentError(evaluated)).toContain('Tramo 2');
  });

  it('keeps the curve in place when the ends of a segment move', () => {
    const segs = createSegmentsForLevel([-6, 6], 2, 2.0, [
      { kind: 'sin', a: 1.2, b: 0.8, y0: 1.0 },
    ]);
    const before = evaluatePiecewiseAt(buildEvaluatedSegments(segs), -2);
    segs[0]!.xStart = -3;
    expect(evaluatePiecewiseAt(buildEvaluatedSegments(segs), -2)).toBe(before);
  });
});
