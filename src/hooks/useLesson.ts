import type { LessonId } from '../core/tutorial';
import { useGameStore } from '../store/gameStore';
import { selectLesson, useTutorial } from '../store/tutorial';

/** Lección que toca enseñar ahora, o null si no hay o no es el momento. */
export function useLesson(): LessonId | null {
  const seen = useTutorial((s) => s.seen);
  return useGameStore((s) =>
    s.status !== 'idle' || s.physicsOpen || s.levelSelectorOpen
      ? null
      : selectLesson(seen, s)
  );
}

/** La misma, mientras deba verse la mano: no si se está tocando o ya está hecha. */
export function useHandLesson(): LessonId | null {
  const lesson = useLesson();
  const isHidden = useTutorial(
    (s) => s.handHidden || (lesson !== null && s.practiced.includes(lesson))
  );
  return isHidden ? null : lesson;
}
