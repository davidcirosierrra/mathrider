import { describe, expect, it } from 'vitest';
import {
  buildEquationFromTemplate,
  compileMathExpression,
  normalizeEquation,
} from './mathEngine';

describe('mathEngine', () => {
  it('normalizes user-friendly notation', () => {
    expect(normalizeEquation('f(x) = sin(x) + 0.5 · cos(2*x)')).toBe(
      'sin(x) + 0.5 * cos(2*x)'
    );
    expect(normalizeEquation('y = sen(π * x)')).toBe('sin(pi * x)');
  });

  it('compiles and evaluates trigonometric and polynomial expressions', () => {
    const res = compileMathExpression('sin(x) + 0.5 * cos(2*x)');
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    expect(res.evaluate(0)).toBeCloseTo(0.5, 5);
    expect(res.evaluate(Math.PI / 2)).toBeCloseTo(0.5, 5);
  });

  it('handles non-finite values safely by returning NaN', () => {
    const res = compileMathExpression('1 / x');
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    expect(Number.isNaN(res.evaluate(0))).toBe(true);
    expect(res.evaluate(2)).toBeCloseTo(0.5, 5);
  });

  it('rejects empty expressions, syntax errors, and unsafe symbols', () => {
    expect(compileMathExpression('   ').ok).toBe(false);
    expect(compileMathExpression('sin(x +').ok).toBe(false);
    expect(compileMathExpression('a = 5').ok).toBe(false);
    expect(compileMathExpression('unknownFn(x)').ok).toBe(false);
  });

  it('formats equation templates cleanly with signed offsets', () => {
    const pos = buildEquationFromTemplate('{A} * sin({F} * x) {D_SIGNED}', {
      amplitude: 1.2,
      frequency: 0.5,
      offset: 0.8,
    });
    expect(pos).toBe('1.2 * sin(0.5 * x) + 0.8');

    const neg = buildEquationFromTemplate('{A} * sin({F} * x) {D_SIGNED}', {
      amplitude: 1,
      frequency: 2,
      offset: -0.5,
    });
    expect(neg).toBe('1.0 * sin(2.0 * x) - 0.5');
  });
});
