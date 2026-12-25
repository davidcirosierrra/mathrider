import { describe, expect, it } from 'vitest';
import { equationToText, parseEquation } from './equations';
import { LEVELS } from './levels';

describe('ecuaciones famosas', () => {
  it('separa subíndices y exponentes', () => {
    expect(parseEquation('= z_{n}^{2} + c')).toEqual([
      { text: '= z', sub: 'n', sup: '2' },
      { text: ' + c', sub: undefined, sup: undefined },
    ]);
    expect(parseEquation('π')).toEqual([
      { text: 'π', sub: undefined, sup: undefined },
    ]);
  });

  it.each(LEVELS)(
    'la de la fase $number tiene un trozo por reliquia',
    ({ equation, collectibles }) => {
      expect(equation.parts).toHaveLength(collectibles.length);
      // Se leen en el orden en que se cruzan
      const xs = collectibles.map(([x]) => x);
      expect(xs).toEqual([...xs].sort((a, b) => a - b));
      for (const part of equation.parts) {
        const drawn = parseEquation(part)
          .flatMap(({ text, sub, sup }) => [text, sub ?? '', sup ?? ''])
          .join('');
        expect(drawn).not.toMatch(/[_^{}]/);
      }
      expect(equationToText(equation)).toContain('=');
    }
  );

  it.each(LEVELS)('la de la fase $number dice para qué sirve', (level) => {
    const { use } = level.equation;
    expect(use).toMatch(/^[A-ZÁÉÍÓÚ].*\.$/);
    // Más no cabe en dos líneas de los créditos
    expect(use.length).toBeLessThanOrEqual(100);
  });

  it('ninguna se repite', () => {
    const names = LEVELS.map(({ equation }) => equation.name);
    expect(new Set(names).size).toBe(LEVELS.length);
  });
});
