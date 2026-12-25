import { describe, expect, it } from 'vitest';
import { getTears } from './papyrus';

describe('papiro', () => {
  it('los fragmentos vecinos encajan', () => {
    const [first, second, third] = [0, 1, 2].map((i) => getTears(4, i, 3));
    expect(first!.right).toEqual(second!.left);
    expect(second!.right).toEqual(third!.left);
    expect(first!.right).not.toEqual(second!.right);
  });

  it('cada fase tiene su rotura, dentro de los límites', () => {
    const { left, right } = getTears(1, 1, 3);
    expect(right).not.toEqual(getTears(2, 1, 3).right);
    [...left, ...right].forEach((offset) =>
      expect(Math.abs(offset)).toBeLessThanOrEqual(1)
    );
  });
});
