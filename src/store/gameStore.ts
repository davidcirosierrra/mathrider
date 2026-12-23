import { create } from 'zustand';
import { getLevelByIndex, type LevelDef } from '../core/levels';
import { createAppSlice, type AppSlice } from './slices/appSlice';
import { createBridgeSlice, type BridgeSlice } from './slices/bridgeSlice';
import {
  createProgressSlice,
  type ProgressSlice,
} from './slices/progressSlice';
import { createRunSlice, type RunSlice } from './slices/runSlice';

/**
 * Un solo store repartido en trozos: cambiar de fase toca varios a la vez y
 * tiene que verse como un único cambio.
 */
export type GameState = AppSlice & BridgeSlice & RunSlice & ProgressSlice;

const firstLevel = getLevelByIndex(0);

export const useGameStore = create<GameState>((...args) => ({
  ...createAppSlice(...args),
  ...createBridgeSlice(firstLevel)(...args),
  ...createRunSlice(firstLevel)(...args),
  ...createProgressSlice(),
}));

export function useCurrentLevel(): LevelDef {
  return useGameStore((s) => getLevelByIndex(s.currentLevelIndex));
}
