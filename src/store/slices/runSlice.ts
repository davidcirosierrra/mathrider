import type { StateCreator } from 'zustand';
import { getLevelByIndex, LEVELS, type LevelDef } from '../../core/levels';
import {
  findPendingLevel,
  mergeRecord,
  scoreRun,
  starsFor,
  type LevelRecord,
} from '../../core/progress';
import type { GameState } from '../gameStore';
import { saveProgress } from './progressSlice';

export type GameStatus = 'idle' | 'running' | 'won' | 'failed';

/** Resultado de la última victoria. */
export interface WinSummary extends LevelRecord {
  relics: number;
  isNewRecord: boolean;
  /** Con esta ya están las diez. */
  isGameCompleted: boolean;
}

interface RunState {
  status: GameStatus;
  /** Cambia en cada tiro y en cada reinicio. */
  runId: number;
  attempts: number;
  elapsedTime: number;
  activeRunSegmentIndex: number | null;
  collectedRelics: boolean[];
  lastWin: WinSummary | null;
  gravity: number;
  friction: number;
  restitution: number;
  initialSpeed: number;
  launchAngle: number;
  physicsOpen: boolean;
  slingshotPull: { dx: number; dy: number } | null;
}

export interface RunSlice extends RunState {
  setActiveRunSegmentIndex: (index: number | null) => void;
  setElapsedTime: (seconds: number) => void;
  collectRelic: (index: number) => void;
  setPhysics: (key: 'gravity' | 'restitution', value: number) => void;
  setLaunch: (speed: number, angle: number) => void;
  setPhysicsOpen: (open: boolean) => void;
  setSlingshotPull: (pull: RunState['slingshotPull']) => void;
  startRun: () => void;
  resetRun: () => void;
  completeLevel: (time: number) => void;
  failRun: () => void;
}

const noRelics = (level: LevelDef) => level.collectibles.map(() => false);

export function createRunState(level: LevelDef): Omit<RunState, 'runId'> {
  const { gravity, friction, restitution } = level.defaultPhysics;
  return {
    status: 'idle',
    attempts: 0,
    elapsedTime: 0,
    activeRunSegmentIndex: null,
    collectedRelics: noRelics(level),
    lastWin: null,
    gravity,
    friction,
    restitution,
    initialSpeed: level.initialSpeed,
    launchAngle: 0,
    physicsOpen: false,
    slingshotPull: null,
  };
}

export const createRunSlice =
  (level: LevelDef): StateCreator<GameState, [], [], RunSlice> =>
  (set) => ({
    ...createRunState(level),
    runId: 0,

    setActiveRunSegmentIndex: (index) =>
      set((state) =>
        state.activeRunSegmentIndex === index
          ? state
          : { activeRunSegmentIndex: index }
      ),

    setElapsedTime: (seconds) => set({ elapsedTime: seconds }),

    collectRelic: (index) =>
      set((state) =>
        state.collectedRelics[index]
          ? state
          : {
              collectedRelics: state.collectedRelics.map(
                (got, i) => got || i === index
              ),
            }
      ),

    setPhysics: (key, value) =>
      set(key === 'gravity' ? { gravity: value } : { restitution: value }),

    setLaunch: (speed, angle) =>
      set({ initialSpeed: speed, launchAngle: angle }),

    setPhysicsOpen: (open) => set({ physicsOpen: open }),

    setSlingshotPull: (pull) => set({ slingshotPull: pull }),

    startRun: () =>
      set((state) => {
        if (state.equationError) return state;
        return {
          status: 'running',
          runId: state.runId + 1,
          attempts: state.attempts + 1,
          elapsedTime: 0,
          activeRunSegmentIndex: null,
          collectedRelics: noRelics(getLevelByIndex(state.currentLevelIndex)),
          physicsOpen: false,
          slingshotPull: null,
        };
      }),

    resetRun: () =>
      set((state) => ({
        status: 'idle',
        runId: state.runId + 1,
        elapsedTime: 0,
        activeRunSegmentIndex: null,
        collectedRelics: noRelics(getLevelByIndex(state.currentLevelIndex)),
      })),

    completeLevel: (time) =>
      set((state) => {
        if (state.status !== 'running') return state;
        const { id, collectibles } = getLevelByIndex(state.currentLevelIndex);
        const relics = state.collectedRelics.filter(Boolean).length;
        const run: LevelRecord = {
          time,
          stars: starsFor(relics, collectibles.length),
          score: scoreRun(time, relics),
          bridge: state.segments,
          launch: {
            speed: state.initialSpeed,
            angle: state.launchAngle,
            gravity: state.gravity,
            restitution: state.restitution,
          },
        };
        const previous = state.progress[id];
        const progress = {
          ...state.progress,
          [id]: mergeRecord(previous, run),
        };
        saveProgress(progress);
        return {
          status: 'won',
          elapsedTime: time,
          progress,
          lastWin: {
            ...run,
            relics,
            isNewRecord: !previous || time < previous.time,
            isGameCompleted:
              !previous && findPendingLevel(progress, LEVELS) === undefined,
          },
        };
      }),

    failRun: () =>
      set((state) =>
        state.status === 'running' ? { status: 'failed' } : state
      ),
  });
