import { beforeAll, describe, expect, it } from 'vitest';
import { loadMathEngine } from './mathEngine';
import {
  evaluateSegments,
  canShift,
  createSegmentsForLevel,
  evaluatePiecewiseAt,
  formatSegmentFormula,
  getFirstSegmentError,
  getOrigin,
  nextKind,
  recentre,
  reshape,
  withOrigin,
  type SegmentDef,
} from './piecewise';

describe('piecewise math engine', () => {
  beforeAll(loadMathEngine);

  it('evaluates each segment independently in Y and supports X gaps between segments', () => {
    const segs = createSegmentsForLevel([-6, 6], 2, 2.0, [
      { kind: 'line', a: 0, y0: 1.0 },
      { kind: 'line', a: 0, y0: 2.5 },
    ]);
    // Open an explicit X gap between segment 1 and segment 2
    segs[0]!.xEnd = -1.0;
    segs[1]!.xStart = 1.0;

    const evaluated = evaluateSegments(segs);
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
    const evaluated = evaluateSegments(segs);
    expect(evaluatePiecewiseAt(evaluated, 0)).toBeNull();
    expect(evaluated[2]!.needsAnchorSlider).toBe(true);
    expect(evaluatePiecewiseAt(evaluated, 4)).toBeCloseTo(0.5, 4);
  });

  it('validates custom expressions without overwriting them', () => {
    const segs = createSegmentsForLevel([-6, 6], 2, 2.0, [
      { kind: 'custom', customExpr: 'x^2 * 0.1', y0: 1.5 },
      { kind: 'custom', customExpr: 'sin(' },
    ]);
    const evaluated = evaluateSegments(segs);
    expect(evaluatePiecewiseAt(evaluated, -2)).toBeCloseTo(1.9, 4);
    expect(segs[0]!.customExpr).toBe('x^2 * 0.1');
    expect(getFirstSegmentError(evaluated)).toContain('Tramo 2');
  });

  it('keeps the curve in place when the ends of a segment move', () => {
    const segs = createSegmentsForLevel([-6, 6], 2, 2.0, [
      { kind: 'sin', a: 1.2, b: 0.8, y0: 1.0 },
    ]);
    const before = evaluatePiecewiseAt(evaluateSegments(segs), -2);
    segs[0]!.xStart = -3;
    expect(evaluatePiecewiseAt(evaluateSegments(segs), -2)).toBe(before);
  });

  it('shifts every kind of curve, starting the free one at x', () => {
    const make = (preset: Partial<SegmentDef>) =>
      createSegmentsForLevel([-4, 4], 1, 2, [{ y0: 0, ...preset }])[0]!;
    const at = (seg: SegmentDef, x: number) =>
      evaluateSegments([seg])[0]!.evaluate(x)!;

    for (const preset of [
      { kind: 'sin', a: 1, b: 1 },
      { kind: 'parabola', a: 0.1, b: 0.3 },
      { kind: 'custom', customExpr: 'sin(x)' },
    ] as Partial<SegmentDef>[]) {
      const seg = make(preset);
      const moved = withOrigin(seg, getOrigin(seg) + 1.5);
      expect(at(moved, 1.5)).toBeCloseTo(at(seg, 0), 5);
      expect(moved).toMatchObject({ xStart: -4, xEnd: 4 });
    }

    const free = make({ kind: 'custom', customExpr: 'max(x, 2x)' });
    expect(formatSegmentFormula(free, 0)).toBe('max(x, 2x) + 0.0');
    // Los paréntesis de una llamada se quedan
    const call = make({ kind: 'custom', customExpr: 'sin( x ) + x' });
    expect(formatSegmentFormula(call, 0)).toBe('sin(x) + x + 0.0');
    expect(formatSegmentFormula(withOrigin(call, -1), 0)).toBe(
      'sin(x + 1.0) + (x + 1.0) + 0.0'
    );
    expect(formatSegmentFormula(withOrigin(free, -1), 0)).toBe(
      'max((x + 1.0), 2(x + 1.0)) + 0.0'
    );
  });

  it('cycles through the functions, skipping the free one', () => {
    const allowed = ['line', 'sin', 'gap', 'custom'] as const;
    expect(nextKind([...allowed], 'line')).toBe('sin');
    expect(nextKind([...allowed], 'gap')).toBe('line');
    expect(nextKind([...allowed], 'custom')).toBe('line');
  });

  it('keeps the centre still when the shape changes', () => {
    const base = createSegmentsForLevel([0, 6], 1, 2)[0]!;
    const at = (seg: SegmentDef, x: number) =>
      evaluateSegments([seg])[0]!.evaluate(x)!;
    const slope = (seg: SegmentDef) => (at(seg, 3.01) - at(seg, 2.99)) / 0.02;

    for (const kind of ['line', 'sin', 'cos', 'parabola', 'tanh'] as const) {
      const seg = { ...base, kind, a: 0.3, b: 0.7, x0: 0.5 };
      expect(at(recentre(seg), 5)).toBeCloseTo(at(seg, 5), 6);
      for (const [key, value] of [
        ['a', -0.2],
        ['b', 1.3],
      ] as const) {
        const next = reshape(seg, key, value);
        expect(at(next, 3)).toBeCloseTo(at(seg, 3), 6);
        if (kind !== 'line') expect(at(next, 5)).not.toBeCloseTo(at(seg, 5), 2);
      }
    }

    // La parábola se curva sin inclinarse y se inclina sin curvarse
    const parabola = { ...base, kind: 'parabola' as const, a: 0.1, b: 0.2 };
    expect(slope(reshape(parabola, 'a', -0.3))).toBeCloseTo(slope(parabola), 6);
    const tilted = reshape(parabola, 'b', -0.5);
    expect(slope(tilted)).toBeCloseTo(-0.5, 6);
    expect(tilted.a).toBe(0.1);
  });

  it('stretches waves both ways from the centre', () => {
    const base = createSegmentsForLevel([0, 6], 1, 2)[0]!;
    const seg = { ...base, kind: 'sin' as const, a: 1, b: 1, x0: 0 };
    const wide = reshape(seg, 'b', 0.5);
    const at = (s: SegmentDef, x: number) =>
      evaluateSegments([s])[0]!.evaluate(x)!;
    expect(at(wide, 5)).toBeCloseTo(at(seg, 4), 6);
    expect(at(wide, 1)).toBeCloseTo(at(seg, 2), 6);
  });

  it('gives way at the height limit instead of getting stuck', () => {
    const base = createSegmentsForLevel([0, 6], 1, 7)[0]!;
    const seg = { ...base, kind: 'tanh' as const, a: 2, b: 1 };
    const next = reshape(seg, 'a', -2);
    expect(next.a).toBe(-2);
    expect(next.y0).toBe(7.5);
  });

  it('only shifts curves that would change', () => {
    const canShiftIt = (preset: Partial<SegmentDef>) =>
      canShift(
        evaluateSegments(createSegmentsForLevel([-4, 4], 1, 2, [preset]))[0]!
      );
    expect(canShiftIt({ kind: 'line', a: 0 })).toBe(false);
    expect(canShiftIt({ kind: 'gap' })).toBe(false);
    expect(canShiftIt({ kind: 'line', a: 0.3 })).toBe(true);
    expect(canShiftIt({ kind: 'sin', a: 1, b: 1 })).toBe(true);
  });

  it('explains a free function that does not exist in its segment', () => {
    const preset = { kind: 'custom', customExpr: 'sqrt(x - 1)' } as const;
    const errors = evaluateSegments(
      createSegmentsForLevel([-6, 6], 2, 2, [preset, preset])
    ).map(({ error }) => error);
    expect(errors[0]).toContain('no existe');
    expect(errors[1]).toBeNull();
  });

  it('keeps the evaluated object of segments that did not change', () => {
    const segs = createSegmentsForLevel([-6, 6], 2, 2);
    const before = evaluateSegments(segs);
    expect(evaluateSegments(segs)).toBe(before);
    const after = evaluateSegments([segs[0]!, { ...segs[1]!, a: 1 }]);
    expect(after[0]).toBe(before[0]);
    expect(after[1]).not.toBe(before[1]);
  });
});
