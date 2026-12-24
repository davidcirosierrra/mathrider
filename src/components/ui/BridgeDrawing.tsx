import { getLaunchX, getLaunchY } from '../../core/launchPad';
import type { LevelDef } from '../../core/levels';
import { launchVelocity, type LaunchSpec } from '../../core/physicsControls';
import { evaluateSegments, type SegmentDef } from '../../core/piecewise';

const WIDTH = 300;
const HEIGHT = 130;
const PAD = 14;
const SAMPLES = 32;
/** Largo de la flecha del tiro por cada m/s. */
const ARROW_SCALE = 0.4;
const ARROW_HEAD = 7;

/** Dibujo del puente con el que se superó una fase, con sus reliquias y su tiro. */
export function BridgeDrawing({
  level,
  bridge,
  launch,
}: {
  level: LevelDef;
  bridge: SegmentDef[];
  launch?: LaunchSpec;
}) {
  const start = { x: getLaunchX(level), y: getLaunchY(level) };
  const [vx, vy] = launch ? launchVelocity(launch.speed, launch.angle) : [0, 0];
  const tip = { x: start.x + vx * ARROW_SCALE, y: start.y + vy * ARROW_SCALE };
  const curves = evaluateSegments(bridge)
    .filter(({ segment }) => segment.kind !== 'gap')
    .map(({ segment: { id, xStart, xEnd }, evaluate }) => ({
      id,
      points: Array.from({ length: SAMPLES + 1 }, (_, i) => {
        const x = xStart + ((xEnd - xStart) * i) / SAMPLES;
        return { x, y: evaluate(x) };
      }).filter((point): point is { x: number; y: number } => point.y !== null),
    }));

  const all = [
    ...curves.flatMap(({ points }) => points),
    ...level.collectibles.map(([x, y]) => ({ x, y })),
    ...(launch ? [start, tip] : []),
  ];
  const xs = all.map(({ x }) => x);
  const ys = all.map(({ y }) => y);
  const [left, bottom] = [Math.min(...xs), Math.min(...ys)];
  const scale = Math.min(
    (WIDTH - 2 * PAD) / (Math.max(...xs) - left),
    (HEIGHT - 2 * PAD) / (Math.max(...ys) - bottom)
  );
  // Centrado en alto: los puentes casi planos no se pegan abajo
  const base = (HEIGHT + (Math.max(...ys) - bottom) * scale) / 2;
  const toX = (x: number) => PAD + (x - left) * scale;
  const toY = (y: number) => base - (y - bottom) * scale;

  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      className="w-full"
      aria-hidden="true"
    >
      {curves.map(({ id, points }) => (
        <polyline
          key={id}
          points={points
            .map(({ x, y }) => `${toX(x).toFixed(1)},${toY(y).toFixed(1)}`)
            .join(' ')}
          fill="none"
          stroke="#d99b26"
          strokeWidth={3}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      ))}
      {level.collectibles.map(([x, y]) => (
        <circle key={x} cx={toX(x)} cy={toY(y)} r={4.5} fill="#fef08a" />
      ))}
      {launch && (
        <g
          transform={`translate(${toX(tip.x)} ${toY(tip.y)}) rotate(${(-Math.atan2(vy, vx) * 180) / Math.PI})`}
          stroke="#67e8f9"
          strokeWidth={2.5}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        >
          <path
            d={`M${-Math.hypot(vx, vy) * ARROW_SCALE * scale} 0H0M${-ARROW_HEAD} ${-ARROW_HEAD * 0.6}L0 0L${-ARROW_HEAD} ${ARROW_HEAD * 0.6}`}
          />
        </g>
      )}
    </svg>
  );
}
