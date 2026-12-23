import { describe, expect, it } from 'vitest';
import { compileMathExpression, normalizeEquation } from './mathEngine';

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
});
