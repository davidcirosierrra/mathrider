import { LEVELS } from '../core/levels';
import { scoreRun, type Progress } from '../core/progress';
import { buildBridge } from '../test/buildBridge';
import { SOLUTIONS } from '../test/solutions';

/** SOLO en la rama ver-final: las diez fases superadas, para ver el final. */
export const DEMO_PROGRESS: Progress = Object.fromEntries(
  LEVELS.map((level, i) => {
    const time = 3.1 + i * 0.4;
    const stars = i % 4 === 1 ? 2 : 3;
    return [
      level.id,
      {
        time,
        stars,
        score: scoreRun(time, stars),
        bridge: buildBridge(level, SOLUTIONS[level.id]!.segments),
        launch: { ...SOLUTIONS[level.id]!.shot, ...level.defaultPhysics },
      },
    ];
  })
);
