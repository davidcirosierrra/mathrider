import { describe, expect, it } from 'vitest';
import { shouldPlayMusic } from './music';

describe('música de fondo', () => {
  const playing = { musicEnabled: true, hasInteracted: true, isHidden: false };

  it('suena con la opción puesta, tras un toque y a la vista', () => {
    expect(shouldPlayMusic(playing)).toBe(true);
  });

  it('calla si falta cualquiera de las tres', () => {
    expect(shouldPlayMusic({ ...playing, musicEnabled: false })).toBe(false);
    expect(shouldPlayMusic({ ...playing, hasInteracted: false })).toBe(false);
    expect(shouldPlayMusic({ ...playing, isHidden: true })).toBe(false);
  });
});
