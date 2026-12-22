import { create } from 'zustand';
import { getLevelByIndex } from '../core/levels';
import {
  ALL_LESSONS,
  BASIC_LESSONS,
  currentLesson,
  practicedLessons,
  type LessonId,
} from '../core/tutorial';
import { useCameraView } from './cameraView';
import { useEditFeedback } from './editFeedback';
import { useGameStore, type GameState } from './gameStore';

const STORAGE_KEY = 'mathrider_tutorial_v1';
/** Lo que se ve «¡Bien!» antes de pasar a lo siguiente. */
const PRAISE_MS = 900;
/** Sin tocar durante este tiempo, vuelve la mano. */
const HAND_RETURN_MS = 3000;
/** Con el aro recién abierto hay que señalarlo enseguida. */
const RING_HAND_MS = 400;
const CAMERA_TURN = 0.15;

interface TutorialState {
  seen: LessonId[];
  /** Hecho en el gesto en curso; pasa a `seen` cuando el jugador para. */
  practiced: LessonId[];
  handHidden: boolean;
}

function loadSeen(): LessonId[] {
  try {
    const raw = globalThis.localStorage?.getItem(STORAGE_KEY);
    if (raw) {
      const { seen } = JSON.parse(raw) as { seen?: unknown };
      if (Array.isArray(seen)) {
        return ALL_LESSONS.filter((id) => seen.includes(id));
      }
    }
  } catch {
    // Sin almacenamiento o dañado: como si fuera la primera vez
  }
  // Quien ya había superado fases antes del tutorial no lo necesita
  const hasProgress =
    Object.keys(useGameStore.getState().completedLevels).length > 0;
  return hasProgress ? [...ALL_LESSONS] : [];
}

function saveSeen(seen: LessonId[]): void {
  try {
    globalThis.localStorage?.setItem(STORAGE_KEY, JSON.stringify({ seen }));
  } catch {
    // Cuota o modo privado: el tutorial volverá a salir
  }
}

export const useTutorial = create<TutorialState>(() => ({
  seen: loadSeen(),
  practiced: [],
  handHidden: false,
}));

export function selectLesson(
  seen: readonly LessonId[],
  game: GameState
): LessonId | null {
  return currentLesson(seen, {
    levelNumber: getLevelByIndex(game.currentLevelIndex).number,
    attempts: game.attempts,
    segments: game.segments,
    selectedIndex: game.selectedSegmentIndex,
  });
}

function markSeen(ids: readonly LessonId[]) {
  const { seen, practiced } = useTutorial.getState();
  const done = new Set([...seen, ...practiced, ...ids]);
  const next = ALL_LESSONS.filter((id) => done.has(id));
  useTutorial.setState({ seen: next, practiced: [], handHidden: false });
  if (next.length !== seen.length) saveSeen(next);
}

/** En los pasos básicos salta los tres; en una pista, solo esa. */
export function skipLesson(id: LessonId) {
  markSeen(BASIC_LESSONS.includes(id) ? BASIC_LESSONS : [id]);
}

/** Empieza de nuevo en la fase actual, sin tocar el puente. */
export function restartTutorial() {
  const game = useGameStore.getState();
  if (game.status !== 'idle') game.resetRun();
  game.setPhysicsOpen(false);
  useTutorial.setState({ seen: [], practiced: [], handHidden: false });
  saveSeen([]);
}

/** Observa la partida y da por aprendido lo que el jugador va haciendo. */
export function trackTutorial(): () => void {
  let praiseTimer: ReturnType<typeof setTimeout> | undefined;
  let handTimer: ReturnType<typeof setTimeout> | undefined;

  const clearTimers = () => {
    clearTimeout(praiseTimer);
    clearTimeout(handTimer);
  };

  const onActivity = () => {
    clearTimers();
    useTutorial.setState({ handHidden: true });
    if (useEditFeedback.getState().isTouching) return;
    if (useTutorial.getState().practiced.length > 0) {
      praiseTimer = setTimeout(() => markSeen([]), PRAISE_MS);
    } else {
      handTimer = setTimeout(
        () => useTutorial.setState({ handHidden: false }),
        useGameStore.getState().physicsOpen ? RING_HAND_MS : HAND_RETURN_MS
      );
    }
  };

  const practice = (ids: LessonId[]) => {
    if (ids.length === 0) return;
    const { seen, practiced } = useTutorial.getState();
    const fresh = ids.filter(
      (id) => !seen.includes(id) && !practiced.includes(id)
    );
    if (fresh.length > 0) {
      useTutorial.setState({ practiced: [...practiced, ...fresh] });
    }
    onActivity();
  };

  const stopGame = useGameStore.subscribe((state, prev) => {
    if (state.status !== prev.status) {
      if (state.status === 'running') {
        // Lanzar enseña a lanzar y retira la pista que hubiera en pantalla
        const shown = selectLesson(useTutorial.getState().seen, prev);
        const expired =
          shown && !BASIC_LESSONS.includes(shown) ? [shown] : [];
        clearTimers();
        markSeen(['launch', ...expired]);
      } else if (state.status === 'won') {
        markSeen(BASIC_LESSONS);
      }
    }
    if (state.runId === prev.runId) {
      if (state.gravity !== prev.gravity) practice(['gravity']);
      if (state.restitution !== prev.restitution) practice(['bounce']);
    }

    const isUndo = state.segmentHistory.length < prev.segmentHistory.length;
    if (
      state.segments !== prev.segments &&
      state.runId === prev.runId &&
      !isUndo
    ) {
      const field = useEditFeedback.getState().edit?.field ?? null;
      practice(practicedLessons(prev.segments, state.segments, field));
    }
  });

  const stopEdit = useEditFeedback.subscribe((state, prev) => {
    if (state.isTouching !== prev.isTouching) onActivity();
  });

  const stopCamera = useCameraView.subscribe((state, prev) => {
    if (state.rig !== prev.rig) return;
    if (Math.abs(state.azimuth) + Math.abs(state.polar) < CAMERA_TURN) return;
    if (!useTutorial.getState().seen.includes('camera')) practice(['camera']);
  });

  return () => {
    clearTimers();
    markSeen([]);
    stopGame();
    stopEdit();
    stopCamera();
  };
}
