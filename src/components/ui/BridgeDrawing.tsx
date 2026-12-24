import { getLaunchX, getLaunchY } from '../../core/launchPad';
import type { LevelDef } from '../../core/levels';
import { launchVelocity, type RunPhysics } from '../../core/physicsControls';
import { evaluateSegments, type SegmentDef } from '../../core/piecewise';

const WIDTH = 300;
const HEIGHT = 130;
const PAD = 14;
const SAMPLES = 32;
/** Largo de la flecha del tiro por cada m/s. */
const ARROW_SCALE = 0.4;
const ARROW_HEAD = 7;
/** Píxeles por m/s² y por unidad de rebote: cada magnitud con su escala. */
const GRAVITY_SCALE = 2;
const BOUNCE_SCALE = 55;

/** Dibujo del puente con el que se superó una fase, con sus reliquias, su tiro, la gravedad y el rebote. */
export function BridgeDrawing({
  level,
  bridge,
  launch,
}: {
  level: LevelDef;
  bridge: SegmentDef[];
  launch?: RunPhysics;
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
      className="w-full overflow-visible"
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
        <g transform={`translate(${toX(start.x)} ${toY(start.y)})`}>
          <Arrow
            angle={-90}
            length={launch.gravity * GRAVITY_SCALE}
            color="#fb923c"
          />
          <Arrow
            angle={90}
            length={launch.restitution * BOUNCE_SCALE}
            color="#67e8f9"
          />
          <Arrow
            angle={(Math.atan2(vy, vx) * 180) / Math.PI}
            length={Math.hypot(vx, vy) * ARROW_SCALE * scale}
            color="#67e8f9"
          />
        </g>
      )}
    </svg>
  );
}

/** Flecha desde el origen, con el ángulo en grados hacia arriba. */
function Arrow({
  angle,
  length,
  color,
}: {
  angle: number;
  length: number;
  color: string;
}) {
  // En las flechas cortas la punta encoge: si no, no se vería el palo
  const head = Math.min(ARROW_HEAD, length * 0.6);
  return (
    <path
      transform={`rotate(${-angle})`}
      d={`M0 0H${length}M${length - head} ${-head * 0.6}L${length} 0L${length - head} ${head * 0.6}`}
      stroke={color}
      strokeWidth={2.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="none"
    />
  );
}
