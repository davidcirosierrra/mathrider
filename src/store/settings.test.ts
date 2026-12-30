import { describe, expect, it } from 'vitest';
import { parseSettings } from './slices/settingsSlice';

describe('ajustes guardados', () => {
  it('sin nada guardado usa el idioma del móvil, con todo puesto', () => {
    expect(parseSettings(null, ['eu-ES'])).toEqual({
      language: 'eu',
      audioEnabled: true,
      musicEnabled: true,
      vibrationEnabled: true,
    });
  });

  it('respeta lo elegido y descarta lo que no se entiende', () => {
    const saved = { language: 'es', audioEnabled: false, vibrationEnabled: 3 };
    expect(parseSettings(saved, ['en'])).toEqual({
      language: 'es',
      audioEnabled: false,
      musicEnabled: false,
      vibrationEnabled: true,
    });
    expect(parseSettings({ language: 'fr' }, ['en']).language).toBe('en');
  });

  it('la música es aparte del sonido en cuanto se elige', () => {
    const quiet = { audioEnabled: false, musicEnabled: true };
    expect(parseSettings(quiet, ['es'])).toMatchObject(quiet);
    const effectsOnly = { audioEnabled: true, musicEnabled: false };
    expect(parseSettings(effectsOnly, ['es'])).toMatchObject(effectsOnly);
  });
});
