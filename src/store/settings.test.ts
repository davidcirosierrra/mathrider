import { describe, expect, it } from 'vitest';
import { parseSettings } from './slices/settingsSlice';

describe('ajustes guardados', () => {
  it('sin nada guardado usa el idioma del móvil, con sonido y vibración', () => {
    expect(parseSettings(null, ['eu-ES'])).toEqual({
      language: 'eu',
      audioEnabled: true,
      vibrationEnabled: true,
    });
  });

  it('respeta lo elegido y descarta lo que no se entiende', () => {
    const saved = { language: 'es', audioEnabled: false, vibrationEnabled: 3 };
    expect(parseSettings(saved, ['en'])).toEqual({
      language: 'es',
      audioEnabled: false,
      vibrationEnabled: true,
    });
    expect(parseSettings({ language: 'fr' }, ['en']).language).toBe('en');
  });
});
