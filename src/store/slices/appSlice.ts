import type { StateCreator } from 'zustand';
import { getLevelByIndex, LEVELS } from '../../core/levels';
import { clamp } from '../../core/math';
import { findPendingLevel } from '../../core/progress';
import type { GameState } from '../gameStore';
import { createBridgeState } from './bridgeSlice';
import { createRunState } from './runSlice';

export type AppScreen = 'splash' | 'home' | 'game' | 'ending';

/** Dónde está el jugador y sus ajustes. */
export interface AppSlice {
  screen: AppScreen;
  currentLevelIndex: number;
  levelSelectorOpen: boolean;
  audioEnabled: boolean;
  setScreen: (screen: AppScreen) => void;
  setLevelSelectorOpen: (open: boolean) => void;
  /** Menú de la partida, en móvil. */
  isMenuOpen: boolean;
  setMenuOpen: (isOpen: boolean) => void;
  toggleAudio: () => void;
  selectLevel: (index: number) => void;
  nextLevel: () => void;
}

export const createAppSlice: StateCreator<GameState, [], [], AppSlice> = (
  set,
  get
) => ({
  screen: 'splash',
  isMenuOpen: false,
  setMenuOpen: (isOpen) => set({ isMenuOpen: isOpen }),
  currentLevelIndex: 0,
  levelSelectorOpen: false,
  audioEnabled: true,

  setScreen: (screen) => set({ screen }),
  setLevelSelectorOpen: (open) => set({ levelSelectorOpen: open }),
  toggleAudio: () => set((state) => ({ audioEnabled: !state.audioEnabled })),

  selectLevel: (index) => {
    set((state) => {
      const currentLevelIndex = clamp(index, 0, LEVELS.length - 1);
      const level = getLevelByIndex(currentLevelIndex);
      return {
        currentLevelIndex,
        levelSelectorOpen: false,
        runId: state.runId + 1,
        ...createBridgeState(level),
        ...createRunState(level),
      };
    });
    void get().prepareCustomKind();
  },

  // Tras la última, la primera que falte
  nextLevel: () => {
    const next = get().currentLevelIndex + 1;
    get().selectLevel(
      next < LEVELS.length
        ? next
        : (findPendingLevel(get().progress, LEVELS) ?? 0)
    );
  },
});
