import type { LevelDef } from '../../core/levels';
import { evaluateSegments, type SegmentDef } from '../../core/piecewise';

const WIDTH = 300;
const HEIGHT = 130;
const PAD = 14;
const SAMPLES = 32;

/** Dibujo del puente con el que se superó una fase, con sus reliquias. */
export function BridgeDrawing({
  level,
  bridge,
}: {
  level: LevelDef;
  bridge: SegmentDef[];
}) {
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
    </svg>
  );
}
