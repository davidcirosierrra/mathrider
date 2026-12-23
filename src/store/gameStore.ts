import { create } from 'zustand';
import {
  buildEquationFromTemplate,
  compileMathExpression,
  type EquationParams,
} from '../core/mathEngine';
import {
  buildEvaluatedSegments,
  createSegmentsForLevel,
  getFirstSegmentError,
  getShiftLimit,
  MIN_SEGMENT_WIDTH,
  SEGMENT_META,
  type SegmentDef,
  type SegmentKind,
  withOrigin,
} from '../core/piecewise';
import { getBridgeDomain } from '../core/launchPad';
import { getLevelByIndex, LEVELS, type LevelDef } from '../core/levels';

export type GameStatus = 'idle' | 'running' | 'won' | 'failed';
export type AppScreen = 'splash' | 'home' | 'game';

export interface PersistedProgress {
  bestRecords: Record<string, number>;
  completedLevels: Record<string, boolean>;
  bestStars: Record<string, number>;
}

const STORAGE_KEY = 'mathrider_progress_v1';

function loadProgress(): PersistedProgress {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return { bestRecords: {}, completedLevels: {}, bestStars: {} };
    }
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { bestRecords: {}, completedLevels: {}, bestStars: {} };
    const parsed = JSON.parse(raw) as Partial<PersistedProgress>;
    return {
      bestRecords: parsed.bestRecords ?? {},
      completedLevels: parsed.completedLevels ?? {},
      bestStars: parsed.bestStars ?? {},
    };
  } catch {
    return { bestRecords: {}, completedLevels: {}, bestStars: {} };
  }
}

function saveProgress(progress: PersistedProgress): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

function buildInitialSegments(level: LevelDef): SegmentDef[] {
  const segments = createSegmentsForLevel(
    level.domain,
    level.segmentCount,
    level.startY,
    level.initialSegments
  );
  // El primero se prolonga hasta la peana sin mover el origen de su curva
  const [xStart] = getBridgeDomain(level);
  return segments.map((seg, i) => (i === 0 ? { ...seg, xStart } : seg));
}

const HISTORY_LIMIT = 50;
/** Slider ticks closer together than this undo as a single edit. */
const EDIT_MERGE_MS = 800;

let lastEdit = { tag: '', at: 0 };
let gestureStart: SegmentDef[] | null = null;

type SegmentEdit = Pick<
  GameState,
  'segments' | 'segmentHistory' | 'equationError'
>;

function commitSegments(
  state: GameState,
  segments: SegmentDef[],
  tag: string
): SegmentEdit {
  const now = Date.now();
  const merge =
    gestureStart !== null ||
    (tag === lastEdit.tag && now - lastEdit.at < EDIT_MERGE_MS);
  lastEdit = { tag, at: now };
  return {
    segments,
    segmentHistory: merge
      ? state.segmentHistory
      : [...state.segmentHistory, state.segments].slice(-HISTORY_LIMIT),
    equationError: getFirstSegmentError(buildEvaluatedSegments(segments)),
  };
}

/** Room a segment has before touching its neighbours or the level edges. */
function getSegmentLimits(state: GameState, index: number): [number, number] {
  const [domMin, domMax] = getBridgeDomain(
    getLevelByIndex(state.currentLevelIndex)
  );
  return [
    state.segments[index - 1]?.xEnd ?? domMin,
    state.segments[index + 1]?.xStart ?? domMax,
  ];
}

export interface GameState {
  screen: AppScreen;
  levels: LevelDef[];
  currentLevelIndex: number;
  equation: string;
  equationError: string | null;
  amplitude: number;
  frequency: number;
  offset: number;
  segments: SegmentDef[];
  segmentHistory: SegmentDef[][];
  selectedSegmentIndex: number;
  activeRunSegmentIndex: number | null;
  collectedRelics: boolean[];
  gravity: number;
  friction: number;
  restitution: number;
  initialSpeed: number;
  launchAngle: number;
  physicsOpen: boolean;
  slingshotPull: { dx: number; dy: number } | null;
  status: GameStatus;
  attempts: number;
  elapsedTime: number;
  lastWinTime: number | null;
  lastWinScore: number;
  lastWinStars: number;
  lastWinAttempts: number;
  lastWinRelics: number;
  isNewRecord: boolean;
  bestRecords: Record<string, number>;
  completedLevels: Record<string, boolean>;
  bestStars: Record<string, number>;
  audioEnabled: boolean;
  levelSelectorOpen: boolean;
  runId: number;

  // Actions
  setScreen: (screen: AppScreen) => void;
  setEquation: (eq: string) => void;
  setParam: (key: keyof EquationParams, value: number) => void;
  selectSegment: (index: number) => void;
  setActiveRunSegmentIndex: (index: number | null) => void;
  setSegmentKind: (index: number, kind: SegmentKind) => void;
  setSegmentParam: (
    index: number,
    key: 'a' | 'b' | 'y0',
    value: number
  ) => void;
  /** Desplaza la curva en x sin mover los extremos del tramo. */
  setSegmentOrigin: (index: number, origin: number) => void;
  setSegmentBounds: (
    index: number,
    edge: 'xStart' | 'xEnd',
    value: number
  ) => void;
  setSegmentRange: (index: number, xStart: number, xEnd: number) => void;
  setSegmentCustomExpr: (index: number, expr: string) => void;
  /** Everything edited between begin and end undoes as one step. */
  beginSegmentGesture: () => void;
  endSegmentGesture: () => void;
  undoSegments: () => void;
  collectRelic: (index: number) => void;
  setPhysics: (
    key: 'gravity' | 'restitution' | 'initialSpeed',
    value: number
  ) => void;
  setLaunchAngle: (angle: number) => void;
  setPhysicsOpen: (open: boolean) => void;
  setSlingshotPull: (pull: { dx: number; dy: number } | null) => void;
  startRun: () => void;
  resetRun: () => void;
  completeLevel: (timeSeconds?: number) => void;
  failRun: () => void;
  selectLevel: (index: number) => void;
  nextLevel: () => void;
  toggleAudio: () => void;
  setLevelSelectorOpen: (open: boolean) => void;
  tickTimer: (delta: number) => void;
}

const initialLevel = getLevelByIndex(0);
const initialProgress = loadProgress();

export const useGameStore = create<GameState>((set, get) => ({
  screen: 'splash',
  levels: LEVELS,
  currentLevelIndex: 0,
  equation: initialLevel.defaultEquation,
  equationError: null,
  amplitude: initialLevel.defaultParams.amplitude,
  frequency: initialLevel.defaultParams.frequency,
  offset: initialLevel.defaultParams.offset,
  segments: buildInitialSegments(initialLevel),
  segmentHistory: [],
  selectedSegmentIndex: 0,
  activeRunSegmentIndex: null,
  collectedRelics: initialLevel.collectibles.map(() => false),
  gravity: initialLevel.defaultPhysics.gravity,
  friction: initialLevel.defaultPhysics.friction,
  restitution: initialLevel.defaultPhysics.restitution,
  initialSpeed: initialLevel.initialSpeed,
  launchAngle: 0,
  physicsOpen: false,
  slingshotPull: null,
  status: 'idle',
  attempts: 0,
  elapsedTime: 0,
  lastWinTime: null,
  lastWinScore: 0,
  lastWinStars: 0,
  lastWinAttempts: 0,
  lastWinRelics: 0,
  isNewRecord: false,
  bestRecords: initialProgress.bestRecords,
  completedLevels: initialProgress.completedLevels,
  bestStars: initialProgress.bestStars,
  audioEnabled: true,
  levelSelectorOpen: false,
  runId: 0,

  setScreen: (screen) => set({ screen }),

  setEquation: (eq) => {
    const res = compileMathExpression(eq);
    set({
      equation: eq,
      equationError: res.ok ? null : res.error,
    });
  },

  setParam: (key, value) => {
    const state = get();
    const level = getLevelByIndex(state.currentLevelIndex);
    const nextParams: EquationParams = {
      amplitude: key === 'amplitude' ? value : state.amplitude,
      frequency: key === 'frequency' ? value : state.frequency,
      offset: key === 'offset' ? value : state.offset,
    };
    const nextEquation = buildEquationFromTemplate(
      level.equationTemplate,
      nextParams
    );
    const res = compileMathExpression(nextEquation);
    set({
      ...nextParams,
      equation: nextEquation,
      equationError: res.ok ? null : res.error,
    });
  },

  selectSegment: (index) => {
    set((state) => ({
      selectedSegmentIndex: Math.max(
        0,
        Math.min(state.segments.length - 1, index)
      ),
    }));
  },

  setActiveRunSegmentIndex: (index) => {
    set((state) =>
      state.activeRunSegmentIndex === index
        ? state
        : { activeRunSegmentIndex: index }
    );
  },

  setSegmentKind: (index, kind) => {
    set((state) => {
      if (state.segments[index]?.kind === kind) return state;
      const next = state.segments.map((seg, i) => {
        if (i !== index) return seg;
        const meta = SEGMENT_META[kind];
        const shape = seg.shapeMemory?.[kind];
        return {
          ...seg,
          kind,
          a: shape?.a ?? meta.defaultA,
          b: shape?.b ?? meta.defaultB,
          shapeMemory: {
            ...seg.shapeMemory,
            [seg.kind]: { a: seg.a, b: seg.b },
          },
        };
      });
      return commitSegments(state, next, `kind-${index}-${kind}`);
    });
  },

  setSegmentParam: (index, key, value) => {
    set((state) => {
      const next = state.segments.map((seg, i) =>
        i === index ? { ...seg, [key]: value } : seg
      );
      return commitSegments(state, next, `${key}-${index}`);
    });
  },

  setSegmentOrigin: (index, origin) => {
    set((state) => {
      const limit = getShiftLimit(
        getLevelByIndex(state.currentLevelIndex).domain
      );
      const clamped = +Math.max(-limit, Math.min(limit, origin)).toFixed(2);
      const next = state.segments.map((seg, i) =>
        i === index ? withOrigin(seg, clamped) : seg
      );
      return commitSegments(state, next, `x0-${index}`);
    });
  },

  setSegmentBounds: (index, edge, value) => {
    set((state) => {
      const [min, max] = getSegmentLimits(state, index);
      const next = state.segments.map((seg, i) => {
        if (i !== index) return seg;
        const clamped =
          edge === 'xStart'
            ? Math.max(min, Math.min(seg.xEnd - MIN_SEGMENT_WIDTH, value))
            : Math.min(max, Math.max(seg.xStart + MIN_SEGMENT_WIDTH, value));
        return { ...seg, [edge]: +clamped.toFixed(2) };
      });
      return commitSegments(state, next, `${edge}-${index}`);
    });
  },

  setSegmentRange: (index, xStart, xEnd) => {
    set((state) => {
      const [min, max] = getSegmentLimits(state, index);
      const start = +Math.max(min, xStart).toFixed(2);
      const end = +Math.min(max, xEnd).toFixed(2);
      if (end - start < MIN_SEGMENT_WIDTH - 0.011) return state;
      const next = state.segments.map((seg, i) =>
        i === index ? { ...seg, xStart: start, xEnd: end } : seg
      );
      return commitSegments(state, next, `range-${index}`);
    });
  },

  setSegmentCustomExpr: (index, expr) => {
    set((state) => {
      const next = state.segments.map((seg, i) =>
        i === index ? { ...seg, customExpr: expr } : seg
      );
      return commitSegments(state, next, `expr-${index}`);
    });
  },

  beginSegmentGesture: () => {
    gestureStart = get().segments;
  },

  endSegmentGesture: () => {
    const before = gestureStart;
    gestureStart = null;
    lastEdit = { tag: '', at: 0 };
    if (!before) return;
    set((state) =>
      state.segments === before
        ? state
        : {
            segmentHistory: [...state.segmentHistory, before].slice(
              -HISTORY_LIMIT
            ),
          }
    );
  },

  undoSegments: () => {
    lastEdit = { tag: '', at: 0 };
    set((state) => {
      const previous = state.segmentHistory.at(-1);
      if (!previous || gestureStart) return state;
      return {
        segments: previous,
        segmentHistory: state.segmentHistory.slice(0, -1),
        equationError: getFirstSegmentError(buildEvaluatedSegments(previous)),
      };
    });
  },

  collectRelic: (index) => {
    set((state) => {
      if (state.collectedRelics[index]) return state;
      const next = state.collectedRelics.slice();
      next[index] = true;
      return { collectedRelics: next };
    });
  },

  setPhysics: (key, value) => {
    set({ [key]: value } as Pick<GameState, typeof key>);
  },

  setLaunchAngle: (angle) => {
    set({ launchAngle: angle });
  },

  setPhysicsOpen: (open) => {
    set({ physicsOpen: open });
  },

  setSlingshotPull: (pull) => {
    set({ slingshotPull: pull });
  },

  startRun: () => {
    const state = get();
    const segError = getFirstSegmentError(
      buildEvaluatedSegments(state.segments)
    );
    if (segError || state.equationError) return;
    const level = getLevelByIndex(state.currentLevelIndex);
    set({
      status: 'running',
      physicsOpen: false,
      slingshotPull: null,
      attempts: state.attempts + 1,
      elapsedTime: 0,
      lastWinTime: null,
      isNewRecord: false,
      activeRunSegmentIndex: null,
      collectedRelics: level.collectibles.map(() => false),
      runId: state.runId + 1,
    });
  },

  resetRun: () => {
    set((state) => {
      const level = getLevelByIndex(state.currentLevelIndex);
      return {
        status: 'idle',
        elapsedTime: 0,
        lastWinTime: null,
        isNewRecord: false,
        collectedRelics: level.collectibles.map(() => false),
        runId: state.runId + 1,
      };
    });
  },

  completeLevel: (timeSeconds) => {
    const state = get();
    if (state.status === 'won') return;
    const level = getLevelByIndex(state.currentLevelIndex);
    const finalTime = Math.max(0.1, timeSeconds ?? state.elapsedTime);
    const prevBest = state.bestRecords[level.id];
    const isNewRecord = prevBest === undefined || finalTime < prevBest;
    const attemptsUsed = Math.max(1, state.attempts);
    const relicsCount = state.collectedRelics.filter(Boolean).length;
    const totalRelics = level.collectibles.length;

    const speedBonus = Math.max(0, Math.round((15 - finalTime) * 50));
    const relicBonus = relicsCount * 250;
    const lastWinScore = 1000 + speedBonus + relicBonus;
    const lastWinStars =
      relicsCount >= totalRelics && totalRelics > 0
        ? 3
        : relicsCount >= 1
          ? 2
          : 1;

    const bestRecords = {
      ...state.bestRecords,
      [level.id]: isNewRecord ? finalTime : prevBest,
    };
    const completedLevels = {
      ...state.completedLevels,
      [level.id]: true,
    };
    const bestStars = {
      ...state.bestStars,
      [level.id]: Math.max(state.bestStars[level.id] ?? 0, lastWinStars),
    };

    saveProgress({ bestRecords, completedLevels, bestStars });

    set({
      status: 'won',
      lastWinTime: finalTime,
      lastWinScore,
      lastWinStars,
      lastWinAttempts: attemptsUsed,
      lastWinRelics: relicsCount,
      isNewRecord,
      bestRecords,
      completedLevels,
      bestStars,
    });
  },

  failRun: () => {
    const state = get();
    if (state.status !== 'running') return;
    set({ status: 'failed' });
  },

  selectLevel: (index) => {
    gestureStart = null;
    lastEdit = { tag: '', at: 0 };
    const safeIndex = Math.max(0, Math.min(LEVELS.length - 1, index));
    const level = getLevelByIndex(safeIndex);
    set((state) => ({
      currentLevelIndex: safeIndex,
      equation: level.defaultEquation,
      equationError: null,
      amplitude: level.defaultParams.amplitude,
      frequency: level.defaultParams.frequency,
      offset: level.defaultParams.offset,
      segments: buildInitialSegments(level),
      segmentHistory: [],
      selectedSegmentIndex: 0,
      activeRunSegmentIndex: null,
      collectedRelics: level.collectibles.map(() => false),
      gravity: level.defaultPhysics.gravity,
      friction: level.defaultPhysics.friction,
      restitution: level.defaultPhysics.restitution,
      initialSpeed: level.initialSpeed,
      launchAngle: 0,
      physicsOpen: false,
      slingshotPull: null,
      status: 'idle',
      attempts: 0,
      elapsedTime: 0,
      lastWinTime: null,
      isNewRecord: false,
      levelSelectorOpen: false,
      runId: state.runId + 1,
    }));
  },

  nextLevel: () => {
    const state = get();
    const nextIdx = (state.currentLevelIndex + 1) % LEVELS.length;
    state.selectLevel(nextIdx);
  },

  toggleAudio: () => {
    set((state) => ({ audioEnabled: !state.audioEnabled }));
  },

  setLevelSelectorOpen: (open) => {
    set({ levelSelectorOpen: open });
  },

  tickTimer: (delta) => {
    set((state) =>
      state.status === 'running'
        ? { elapsedTime: state.elapsedTime + delta }
        : state
    );
  },
}));

export function formatRecordTime(seconds: number | undefined): string {
  if (seconds === undefined || !Number.isFinite(seconds)) return '--:--';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  const tenths = Math.floor((seconds % 1) * 10);
  if (mins > 0) {
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(secs).padStart(2, '0')}.${tenths}s`;
}
