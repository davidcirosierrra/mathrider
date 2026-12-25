import type { StateCreator } from 'zustand';
import {
  detectLanguage,
  isLanguage,
  type Language,
} from '../../i18n/languages';
import type { GameState } from '../gameStore';
import { readStored, writeStored } from '../storage';

const STORAGE_KEY = 'mathrider_settings_v1';

/** Preferencias del jugador; se guardan al cambiarlas. */
export interface Settings {
  language: Language;
  audioEnabled: boolean;
  vibrationEnabled: boolean;
}

export interface SettingsSlice extends Settings {
  changeSettings: (changes: Partial<Settings>) => void;
}

/** Lo que falte o no se entienda queda como de fábrica. */
export function parseSettings(
  saved: unknown,
  preferredLanguages: readonly string[]
): Settings {
  const { language, audioEnabled, vibrationEnabled } = (
    typeof saved === 'object' && saved !== null ? saved : {}
  ) as Record<string, unknown>;
  return {
    language: isLanguage(language)
      ? language
      : detectLanguage(preferredLanguages),
    audioEnabled: audioEnabled !== false,
    vibrationEnabled: vibrationEnabled !== false,
  };
}

export const createSettingsSlice: StateCreator<
  GameState,
  [],
  [],
  SettingsSlice
> = (set, get) => ({
  ...parseSettings(
    readStored(STORAGE_KEY),
    globalThis.navigator?.languages ?? []
  ),
  changeSettings: (changes) => {
    set(changes);
    const { language, audioEnabled, vibrationEnabled } = get();
    writeStored(STORAGE_KEY, { language, audioEnabled, vibrationEnabled });
  },
});
