import type { StateCreator } from 'zustand';
import { getLevelByIndex, LEVELS } from '../../core/levels';
import { HELP_KEY, isHelpKnown, OLD_TUTORIAL_KEY } from '../../core/help';
import { clamp } from '../../core/math';
import { findPendingLevel } from '../../core/progress';
import type { GameState } from '../gameStore';
import { readStored, writeStored } from '../storage';
import { createBridgeState } from './bridgeSlice';
import { createRunState } from './runSlice';

export type AppScreen = 'splash' | 'home' | 'game' | 'ending';

/** Dónde está el jugador y sus ajustes. */
export interface AppSlice {
  screen: AppScreen;
  currentLevelIndex: number;
  levelSelectorOpen: boolean;
  setScreen: (screen: AppScreen) => void;
  setLevelSelectorOpen: (open: boolean) => void;
  /** Menú de la partida, en móvil. */
  isMenuOpen: boolean;
  setMenuOpen: (isOpen: boolean) => void;
  isSettingsOpen: boolean;
  setSettingsOpen: (isOpen: boolean) => void;
  isAboutOpen: boolean;
  setAboutOpen: (isOpen: boolean) => void;
  isHelpOpen: boolean;
  /** Ya la ha visto o no la necesita: no sale sola al entrar a jugar. */
  isHelpSeen: boolean;
  openHelp: () => void;
  closeHelp: () => void;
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

  isSettingsOpen: false,
  setSettingsOpen: (isOpen) => set({ isSettingsOpen: isOpen }),
  isAboutOpen: false,
  setAboutOpen: (isOpen) => set({ isAboutOpen: isOpen }),

  isHelpOpen: false,
  isHelpSeen: isHelpKnown(readStored(HELP_KEY), readStored(OLD_TUTORIAL_KEY)),
  openHelp: () => set({ isHelpOpen: true }),
  closeHelp: () => {
    set({ isHelpOpen: false, isHelpSeen: true });
    writeStored(HELP_KEY, { isSeen: true });
  },

  setScreen: (screen) =>
    set(({ isHelpOpen, isHelpSeen, progress }) => {
      const isNew = !isHelpSeen && Object.keys(progress).length === 0;
      return {
        screen,
        isMenuOpen: false,
        isHelpOpen: isHelpOpen || (screen === 'game' && isNew),
      };
    }),
  setLevelSelectorOpen: (open) => set({ levelSelectorOpen: open }),

  selectLevel: (index) => {
    set((state) => {
      const currentLevelIndex = clamp(index, 0, LEVELS.length - 1);
      const level = getLevelByIndex(currentLevelIndex);
      return {
        currentLevelIndex,
        levelSelectorOpen: false,
        isMenuOpen: false,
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
