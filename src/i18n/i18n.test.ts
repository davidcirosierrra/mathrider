import { describe, expect, it } from 'vitest';
import { LEVELS } from '../core/levels';
import { getStageText, MESSAGES } from './index';
import { detectLanguage, LANGUAGES } from './languages';

/** Rutas de todos los textos, para comparar idiomas entre sí. */
function listTexts(value: unknown, path = ''): [string, string][] {
  if (typeof value === 'string') return [[path, value]];
  if (typeof value === 'function') {
    return [[path, String((value as (...args: unknown[]) => string)(2, 5, 1))]];
  }
  return Object.entries(value as object).flatMap(([key, child]) =>
    listTexts(child, `${path}/${key}`)
  );
}

describe('idiomas', () => {
  it.each(LANGUAGES)('%s tiene textos para todas las fases', (language) => {
    for (const level of LEVELS) {
      const { name, equation, use } = getStageText(MESSAGES[language], level);
      expect(name && equation).toBeTruthy();
      expect(use).toMatch(/\.$/);
      // Más no cabe en dos líneas de los créditos
      expect(use.length).toBeLessThanOrEqual(100);
    }
    const names = LEVELS.map(
      (level) => getStageText(MESSAGES[language], level).equation
    );
    expect(new Set(names).size).toBe(LEVELS.length);
  });

  it.each(['eu', 'en'] as const)('en %s no falta ningún texto', (language) => {
    const translated = new Map(listTexts(MESSAGES[language]));
    for (const [path, original] of listTexts(MESSAGES.es)) {
      // Vacío solo donde también lo está en castellano
      expect([path, Boolean(translated.get(path))]).toEqual([
        path,
        Boolean(original),
      ]);
    }
  });

  it('elige el primer idioma del móvil que conoce', () => {
    expect(detectLanguage(['eu-ES', 'es-ES'])).toBe('eu');
    expect(detectLanguage(['fr-FR', 'es-MX'])).toBe('es');
    expect(detectLanguage(['de'])).toBe('en');
    expect(detectLanguage([])).toBe('en');
  });
});
