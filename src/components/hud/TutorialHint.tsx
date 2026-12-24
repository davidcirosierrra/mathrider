import { useEffect } from 'react';
import { SEGMENT_META } from '../../core/piecewise';
import {
  lessonTarget,
  lessonText,
  READ_ONLY_LESSONS,
  TUTORIAL_LABELS,
} from '../../core/tutorial';
import { useCoarsePointer } from '../../hooks/useCoarsePointer';
import { useLesson } from '../../hooks/useLesson';
import { useEditFeedback } from '../../store/editFeedback';
import { useGameStore } from '../../store/gameStore';
import { skipLesson, trackTutorial, useTutorial } from '../../store/tutorial';
import { Button } from '../ui/Button';
import { DoneIcon } from '../ui/icons';

/** Frase del tutorial. Cede el sitio a EditReadout mientras se edita. */
export function TutorialHint() {
  useEffect(() => trackTutorial(), []);

  const lesson = useLesson();
  const isTouch = useCoarsePointer();
  const isDone = useTutorial(
    (s) => lesson !== null && s.practiced.includes(lesson)
  );
  const isEditing = useEditFeedback(
    (s) => s.edit !== null || s.physics !== null
  );
  const isPulling = useGameStore((s) => s.slingshotPull !== null);
  const isRingOpen = useGameStore((s) => s.physicsOpen);
  const secondLabel = useGameStore((s) => {
    const index = lessonTarget('second', s.segments, s.selectedSegmentIndex);
    const kind = index === null ? 'sin' : s.segments[index]!.kind;
    return (
      SEGMENT_META[kind].sliders.find((spec) => spec.key === 'b')?.label ?? ''
    );
  });

  if (!lesson || isEditing || isPulling) return null;

  return (
    <div
      role="status"
      className="hud-surface pointer-events-none fixed top-36 left-1/2 z-20 flex w-max max-w-[calc(100vw-13rem)] -translate-x-1/2 items-center gap-3 py-1 pr-1.5 pl-3 text-sm font-bold text-yellow-300 short:top-1.5 short:-ml-7 short:max-w-[calc(100vw-14.5rem)] short:text-xs"
    >
      {isDone ? (
        <span className="flex items-center gap-1.5 py-1.5 pr-2 text-emerald-400">
          <DoneIcon className="h-4 w-4" /> {TUTORIAL_LABELS.done}
        </span>
      ) : (
        <>
          <span>{lessonText(lesson, isTouch, secondLabel, isRingOpen)}</span>
          <Button
            size="sm"
            className="pointer-events-auto"
            onClick={() => skipLesson(lesson)}
          >
            {READ_ONLY_LESSONS.includes(lesson)
              ? TUTORIAL_LABELS.read
              : TUTORIAL_LABELS.skip}
          </Button>
        </>
      )}
    </div>
  );
}
