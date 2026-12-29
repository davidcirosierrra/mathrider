import { create } from 'zustand';
import { getLevelByIndex, type LevelDef } from '../core/levels';
import { createAppSlice, type AppSlice } from './slices/appSlice';
import { createBridgeSlice, type BridgeSlice } from './slices/bridgeSlice';
import {
  createProgressSlice,
  type ProgressSlice,
} from './slices/progressSlice';
import { createRunSlice, type RunSlice } from './slices/runSlice';
import {
  createSettingsSlice,
  type SettingsSlice,
} from './slices/settingsSlice';

/**
 * Un solo store repartido en trozos: cambiar de fase toca varios a la vez y
 * tiene que verse como un único cambio.
 */
export type GameState = AppSlice &
  BridgeSlice &
  RunSlice &
  ProgressSlice &
  SettingsSlice;

const firstLevel = getLevelByIndex(0);

export const useGameStore = create<GameState>((...args) => ({
  ...createAppSlice(...args),
  ...createBridgeSlice(firstLevel)(...args),
  ...createRunSlice(firstLevel)(...args),
  ...createProgressSlice(...args),
  ...createSettingsSlice(...args),
}));

export function useCurrentLevel(): LevelDef {
  return useGameStore((s) => getLevelByIndex(s.currentLevelIndex));
}

/** Otra pantalla tapa la partida entera: el tiro espera a que se cierre. */
export function isGameCovered(state: GameState): boolean {
  return state.isHelpOpen || state.isSettingsOpen || state.levelSelectorOpen;
}
