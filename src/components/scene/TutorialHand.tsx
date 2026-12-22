import { Html } from '@react-three/drei';
import { getLaunchX } from '../../core/launchPad';
import { getLevelByIndex } from '../../core/levels';
import { buildEvaluatedSegments } from '../../core/piecewise';
import { lessonTarget } from '../../core/tutorial';
import { useCoarsePointer } from '../../hooks/useCoarsePointer';
import { useHandLesson } from '../../hooks/useLesson';
import { useGameStore } from '../../store/gameStore';
import { TutorialCue } from '../hud/TutorialCue';

/** Mano del tutorial sobre el tramo o el orbe; la del giroscopio va en su botón. */
export function TutorialHand() {
  const lesson = useHandLesson();
  const isTouch = useCoarsePointer();
  const segments = useGameStore((s) => s.segments);
  const selectedIndex = useGameStore((s) => s.selectedSegmentIndex);
  const levelIndex = useGameStore((s) => s.currentLevelIndex);

  if (!lesson || lesson === 'camera') return null;
  // Con ratón, la frecuencia se cambia en el panel y no en el puente
  if (lesson === 'second' && !isTouch) return null;

  let position: [number, number, number];
  const target = lessonTarget(lesson, segments, selectedIndex);
  if (target === null) {
    const level = getLevelByIndex(levelIndex);
    const y = level.startY + (lesson === 'retry' ? 1.95 : 0.65);
    position = [getLaunchX(level), y, 0];
  } else {
    const { segment, evaluate, anchorY } =
      buildEvaluatedSegments(segments)[target]!;
    const along = lesson === 'edge' ? 0.85 : 0.5;
    const x = segment.xStart + (segment.xEnd - segment.xStart) * along;
    position = [x, evaluate(x) ?? anchorY, 0];
  }

  return (
    <Html position={position} style={{ pointerEvents: 'none' }}>
      <TutorialCue key={lesson} lesson={lesson} isTouch={isTouch} />
    </Html>
  );
}
