import { describe, expect, it } from 'vitest';
import { getCreditsSpeed } from './creditsPace';

/** Segundos en recorrer de `from` a `to`, en altos de pantalla. */
function travel(from: number, to: number): number {
  let seconds = 0;
  for (let at = from; at < to; seconds += 1 / 60) {
    at += getCreditsSpeed(at, false) / 60;
  }
  return seconds;
}

describe('ritmo de los créditos', () => {
  it('frena en el centro y acelera entre ecuaciones', () => {
    expect(getCreditsSpeed(0, false)).toBeLessThan(getCreditsSpeed(0.3, false));
    expect(getCreditsSpeed(-0.3, false)).toBe(getCreditsSpeed(0.3, false));
    expect(getCreditsSpeed(Infinity, false)).toBeGreaterThan(
      getCreditsSpeed(0.3, false)
    );
  });

  it('da tiempo a leer cada fase sin eternizarse', () => {
    const seconds = travel(-0.5, 0.5);
    expect(seconds).toBeGreaterThan(7);
    expect(seconds).toBeLessThan(12);
  });

  it('acelerado va igual de rápido en todas partes', () => {
    expect(getCreditsSpeed(0, true)).toBe(getCreditsSpeed(1, true));
    expect(getCreditsSpeed(0, true)).toBeGreaterThan(getCreditsSpeed(1, false));
  });
});
