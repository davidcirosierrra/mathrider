import { MIN_SEGMENT_WIDTH, SEGMENT_META, type SegmentDef } from './piecewise';

export interface Point {
  x: number;
  y: number;
}

/** Finger travel (px) before a gesture is recognised and locked. */
export const TOUCH_SLOP = 8;
export const MOUSE_SLOP = 4;

/** Finger rotation that sweeps a shape parameter across its whole range. */
const FULL_SWEEP = (Math.PI * 2) / 3;

export function lockDrag(
  dx: number,
  dy: number,
  slop: number
): 'height' | 'edge' | null {
  if (Math.hypot(dx, dy) < slop) return null;
  return Math.abs(dy) >= Math.abs(dx) ? 'height' : 'edge';
}

/** Compares how far each finger travelled along the line between them and around it. */
export function lockTwoFinger(
  startDistance: number,
  distance: number,
  angleDelta: number
): 'pinch' | 'rotate' | null {
  const radial = Math.abs(distance - startDistance) / 2;
  const tangential = (Math.abs(angleDelta) * startDistance) / 2;
  if (Math.max(radial, tangential) < TOUCH_SLOP) return null;
  return radial >= tangential ? 'pinch' : 'rotate';
}

/** Screen angle between two fingers, counter-clockwise positive. */
export function fingerAngle(a: Point, b: Point): number {
  return Math.atan2(a.y - b.y, b.x - a.x);
}

export function wrapAngle(angle: number): number {
  return Math.atan2(Math.sin(angle), Math.cos(angle));
}

/** New primary parameter after rotating, or null if the function has none. */
export function rotateShape(seg: SegmentDef, angleDelta: number): number | null {
  const spec = SEGMENT_META[seg.kind].sliders.find((s) => s.key === 'a');
  if (!spec) return null;

  const raw =
    seg.kind === 'line'
      ? Math.tan(
          Math.max(
            Math.atan(spec.min),
            Math.min(Math.atan(spec.max), Math.atan(seg.a) + angleDelta)
          )
        )
      : seg.a + (angleDelta / FULL_SWEEP) * (spec.max - spec.min);

  return +Math.max(spec.min, Math.min(spec.max, raw)).toFixed(2);
}

/** Symmetric resize around the segment centre. */
export function pinchRange(
  seg: SegmentDef,
  widthDelta: number
): [number, number] {
  const centre = (seg.xStart + seg.xEnd) / 2;
  const width = seg.xEnd - seg.xStart + widthDelta;
  const half = Math.max(MIN_SEGMENT_WIDTH, width) / 2;
  return [centre - half, centre + half];
}

export function distanceToPolyline(
  p: Point,
  line: Point[]
): { distance: number; t: number } {
  let best = { distance: Infinity, t: 0 };
  for (let i = 0; i < line.length - 1; i++) {
    const a = line[i]!;
    const b = line[i + 1]!;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const lengthSq = dx * dx + dy * dy || 1;
    const k = Math.max(
      0,
      Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / lengthSq)
    );
    const distance = Math.hypot(p.x - a.x - k * dx, p.y - a.y - k * dy);
    if (distance < best.distance) {
      best = { distance, t: (i + k) / (line.length - 1) };
    }
  }
  return best;
}
