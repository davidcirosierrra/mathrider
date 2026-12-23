import { Html } from '@react-three/drei';
import {
  getLaunchX,
  getLaunchY,
  getRingBase,
  getWeightAnchor,
} from '../../core/launchPad';
import { evaluateSegments } from '../../core/piecewise';
import {
  gravityToWeightDrop,
  restitutionToBounce,
} from '../../core/physicsControls';
import { lessonTarget } from '../../core/tutorial';
import { useCoarsePointer } from '../../hooks/useCoarsePointer';
import { useHandLesson } from '../../hooks/useLesson';
import { useCurrentLevel, useGameStore } from '../../store/gameStore';
import { TutorialCue } from '../hud/TutorialCue';

/** Mano del tutorial sobre el tramo o el orbe; la del giroscopio va en su botón. */
export function TutorialHand() {
  const lesson = useHandLesson();
  const isTouch = useCoarsePointer();
  const segments = useGameStore((s) => s.segments);
  const selectedIndex = useGameStore((s) => s.selectedSegmentIndex);
  const gravity = useGameStore((s) => s.gravity);
  const restitution = useGameStore((s) => s.restitution);
  const isRingOpen = useGameStore((s) => s.physicsOpen);
  const level = useCurrentLevel();

  if (!lesson || lesson === 'camera') return null;
  // Con ratón, la frecuencia se cambia en el panel y no en el puente
  if (lesson === 'second' && !isTouch) return null;

  let position: [number, number, number];
  const target = lessonTarget(lesson, segments, selectedIndex);
  if (lesson === 'gravity') {
    const anchor = getWeightAnchor(level);
    position = [anchor.x, anchor.y - gravityToWeightDrop(gravity), 0];
  } else if (lesson === 'bounce' && isRingOpen) {
    const y = getRingBase(level) + restitutionToBounce(restitution);
    position = [getLaunchX(level), y, 0];
  } else if (target === null) {
    const y = getLaunchY(level) + (lesson === 'retry' ? 1.3 : 0);
    position = [getLaunchX(level), y, 0];
  } else {
    const { segment, evaluate, anchorY } = evaluateSegments(segments)[target]!;
    const along = lesson === 'edge' ? 0.85 : 0.5;
    const x = segment.xStart + (segment.xEnd - segment.xStart) * along;
    position = [x, evaluate(x) ?? anchorY, 0];
  }

  return (
    <Html position={position} style={{ pointerEvents: 'none' }}>
      <TutorialCue
        key={lesson}
        lesson={lesson}
        isTouch={isTouch}
        motion={lesson === 'bounce' && isRingOpen ? 'vertical' : undefined}
      />
    </Html>
  );
}
