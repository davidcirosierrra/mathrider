import type { StateCreator } from 'zustand';
import { getBridgeDomain } from '../../core/launchPad';
import { getLevelByIndex, type LevelDef } from '../../core/levels';
import { clamp } from '../../core/math';
import { isMathEngineReady, loadMathEngine } from '../../core/mathEngine';
import {
  changeKind,
  createSegmentsForLevel,
  evaluateSegments,
  getFirstSegmentError,
  getShiftLimit,
  MIN_SEGMENT_WIDTH,
  reshape,
  withOrigin,
  type SegmentDef,
  type SegmentError,
  type SegmentKind,
} from '../../core/piecewise';
import type { SharedBridge } from '../../core/sharedBridge';
import type { GameState } from '../gameStore';

const HISTORY_LIMIT = 50;
/** Ediciones iguales más seguidas que esto se deshacen de una vez. */
const EDIT_MERGE_MS = 800;

interface BridgeState {
  segments: SegmentDef[];
  segmentHistory: SegmentDef[][];
  selectedSegmentIndex: number;
  equationError: SegmentError | null;
  /** Última edición, para juntar en un paso los tics de un slider. */
  lastEdit: { tag: string; at: number };
  /** Puente al empezar el gesto en curso. */
  gestureStart: SegmentDef[] | null;
  /** Puente que ha llegado en un enlace; sin tocarlo, ganar no puntúa. */
  sharedSegments: SegmentDef[] | null;
}

export interface BridgeSlice extends BridgeState {
  selectSegment: (index: number) => void;
  setSegmentKind: (index: number, kind: SegmentKind) => void;
  setSegmentHeight: (index: number, value: number) => void;
  /**
   * Cambia la forma sin mover el centro del tramo. Con `from`, parte de ese
   * tramo y no del actual.
   */
  setSegmentShape: (
    index: number,
    key: 'a' | 'b',
    value: number,
    from?: SegmentDef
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
  /** Todo lo editado entre begin y end se deshace como un solo paso. */
  beginSegmentGesture: () => void;
  endSegmentGesture: () => void;
  undoSegments: () => void;
  /** Abre la fase de un enlace con su puente y su tiro. */
  openSharedBridge: (shared: SharedBridge) => void;
  /** Carga mathjs si la fase deja escribir funciones. */
  prepareCustomKind: () => Promise<void>;
}

const NO_EDIT = { tag: '', at: 0 };

const findError = (segments: SegmentDef[]) =>
  getFirstSegmentError(evaluateSegments(segments));

/** Puente recién estrenado de una fase. */
export function createBridgeState(level: LevelDef): BridgeState {
  // El primer tramo llega hasta la peana sin mover el origen de su curva
  const [xStart] = getBridgeDomain(level);
  const segments = createSegmentsForLevel(
    level.domain,
    level.segmentCount,
    level.startY,
    level.initialSegments
  ).map((seg, i) => (i === 0 ? { ...seg, xStart } : seg));

  return {
    segments,
    segmentHistory: [],
    selectedSegmentIndex: 0,
    equationError: findError(segments),
    lastEdit: NO_EDIT,
    gestureStart: null,
    sharedSegments: null,
  };
}

const pushHistory = (state: BridgeState, segments: SegmentDef[]) =>
  [...state.segmentHistory, segments].slice(-HISTORY_LIMIT);

function editSegment(
  state: BridgeState,
  index: number,
  tag: string,
  edit: (seg: SegmentDef) => SegmentDef
): Partial<BridgeState> {
  const segments = state.segments.map((seg, i) =>
    i === index ? edit(seg) : seg
  );
  const at = Date.now();
  const { lastEdit, gestureStart } = state;
  const isSameEdit =
    gestureStart !== null ||
    (tag === lastEdit.tag && at - lastEdit.at < EDIT_MERGE_MS);
  return {
    segments,
    lastEdit: { tag, at },
    segmentHistory: isSameEdit
      ? state.segmentHistory
      : pushHistory(state, state.segments),
    equationError: findError(segments),
  };
}

/** Hueco de un tramo hasta sus vecinos o los bordes de la fase. */
export function getSegmentLimits(
  segments: SegmentDef[],
  index: number,
  level: LevelDef
): [number, number] {
  const [min, max] = getBridgeDomain(level);
  return [segments[index - 1]?.xEnd ?? min, segments[index + 1]?.xStart ?? max];
}

export const createBridgeSlice =
  (level: LevelDef): StateCreator<GameState, [], [], BridgeSlice> =>
  (set, get) => ({
    ...createBridgeState(level),

    selectSegment: (index) =>
      set((state) => ({
        selectedSegmentIndex: clamp(index, 0, state.segments.length - 1),
      })),

    setSegmentKind: (index, kind) =>
      set((state) =>
        state.segments[index]?.kind === kind
          ? state
          : editSegment(state, index, `kind-${index}-${kind}`, (seg) =>
              changeKind(seg, kind)
            )
      ),

    setSegmentHeight: (index, y0) =>
      set((state) =>
        editSegment(state, index, `y0-${index}`, (seg) => ({ ...seg, y0 }))
      ),

    setSegmentShape: (index, key, value, from) =>
      set((state) => {
        const { domain } = getLevelByIndex(state.currentLevelIndex);
        return editSegment(state, index, `${key}-${index}`, (seg) =>
          reshape(from ?? seg, key, value, getShiftLimit(domain))
        );
      }),

    setSegmentOrigin: (index, origin) =>
      set((state) => {
        const { domain } = getLevelByIndex(state.currentLevelIndex);
        const limit = getShiftLimit(domain);
        const value = +clamp(origin, -limit, limit).toFixed(2);
        return editSegment(state, index, `x0-${index}`, (seg) =>
          withOrigin(seg, value)
        );
      }),

    setSegmentBounds: (index, edge, value) =>
      set((state) => {
        const level = getLevelByIndex(state.currentLevelIndex);
        const [min, max] = getSegmentLimits(state.segments, index, level);
        return editSegment(state, index, `${edge}-${index}`, (seg) => {
          const bounded =
            edge === 'xStart'
              ? clamp(value, min, seg.xEnd - MIN_SEGMENT_WIDTH)
              : Math.min(max, Math.max(seg.xStart + MIN_SEGMENT_WIDTH, value));
          return { ...seg, [edge]: +bounded.toFixed(2) };
        });
      }),

    setSegmentRange: (index, xStart, xEnd) =>
      set((state) => {
        const level = getLevelByIndex(state.currentLevelIndex);
        const [min, max] = getSegmentLimits(state.segments, index, level);
        const start = +Math.max(min, xStart).toFixed(2);
        const end = +Math.min(max, xEnd).toFixed(2);
        // El margen absorbe el redondeo a centésimas
        if (end - start < MIN_SEGMENT_WIDTH - 0.011) return state;
        return editSegment(state, index, `range-${index}`, (seg) => ({
          ...seg,
          xStart: start,
          xEnd: end,
        }));
      }),

    setSegmentCustomExpr: (index, expr) =>
      set((state) =>
        editSegment(state, index, `expr-${index}`, (seg) => ({
          ...seg,
          customExpr: expr,
        }))
      ),

    openSharedBridge: ({ levelIndex, segments, launch }) => {
      get().selectLevel(levelIndex);
      set({
        segments,
        sharedSegments: segments,
        equationError: findError(segments),
        initialSpeed: launch.speed,
        launchAngle: launch.angle,
        gravity: launch.gravity,
        restitution: launch.restitution,
      });
    },

    prepareCustomKind: async () => {
      const { allowedKinds } = getLevelByIndex(get().currentLevelIndex);
      if (isMathEngineReady() || !allowedKinds.includes('custom')) return;
      await loadMathEngine();
      // Lista nueva con los mismos tramos: obliga a volver a evaluarlos
      set(({ segments, sharedSegments }) => {
        const refreshed = [...segments];
        return {
          segments: refreshed,
          // Sigue siendo el mismo puente
          sharedSegments:
            sharedSegments === segments ? refreshed : sharedSegments,
          equationError: findError(refreshed),
        };
      });
    },

    beginSegmentGesture: () =>
      set((state) => ({ gestureStart: state.segments })),

    endSegmentGesture: () =>
      set((state) => {
        const before = state.gestureStart;
        const ended = { gestureStart: null, lastEdit: NO_EDIT };
        if (!before || before === state.segments) return ended;
        return { ...ended, segmentHistory: pushHistory(state, before) };
      }),

    undoSegments: () =>
      set((state) => {
        const previous = state.segmentHistory.at(-1);
        if (!previous || state.gestureStart) return state;
        return {
          segments: previous,
          segmentHistory: state.segmentHistory.slice(0, -1),
          equationError: findError(previous),
          lastEdit: NO_EDIT,
        };
      }),
  });
