import { READ_ONLY_LESSONS, type LessonId } from '../core/tutorial';
import { useGameStore } from '../store/gameStore';
import { selectLesson, useTutorial } from '../store/tutorial';

/** Lección que toca enseñar ahora, o null si no hay o no es el momento. */
export function useLesson(): LessonId | null {
  const seen = useTutorial((s) => s.seen);
  const lesson = useGameStore((s) =>
    s.status !== 'idle' || s.levelSelectorOpen ? null : selectLesson(seen, s)
  );
  const physicsOpen = useGameStore((s) => s.physicsOpen);
  // Con el aro a la vista solo tiene sentido la pista del rebote
  return physicsOpen && lesson !== 'bounce' ? null : lesson;
}

/** La misma, mientras deba verse la mano: no si se está tocando o ya está hecha. */
export function useHandLesson(): LessonId | null {
  const lesson = useLesson();
  const isHidden = useTutorial(
    (s) => s.handHidden || (lesson !== null && s.practiced.includes(lesson))
  );
  const hasHand = lesson !== null && !READ_ONLY_LESSONS.includes(lesson);
  return isHidden || !hasHand ? null : lesson;
}
