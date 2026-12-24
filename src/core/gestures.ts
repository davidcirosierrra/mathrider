import { clamp } from './math';
import {
  clampFrom,
  MIN_SEGMENT_WIDTH,
  SEGMENT_META,
  type SegmentDef,
} from './piecewise';

export interface Point {
  x: number;
  y: number;
}

/** Finger travel (px) before a gesture is recognised and locked. */
export const TOUCH_SLOP = 8;
export const MOUSE_SLOP = 4;

/** Finger rotation that sweeps a shape parameter across its whole range. */
const FULL_SWEEP = (Math.PI * 2) / 3;

/** Finger travel (px) that sweeps a parameter across its whole range. */
const FULL_TRAVEL = 120;

export function lockDrag(
  dx: number,
  dy: number,
  slop: number
): 'height' | 'edge' | null {
  if (Math.hypot(dx, dy) < slop) return null;
  return Math.abs(dy) >= Math.abs(dx) ? 'height' : 'edge';
}

export type TwoFingerMode = 'shape' | 'second' | 'stretch' | 'pinch' | 'rotate';

/** Un solo dedo que se mueve desplaza el centro tanto como gira: ahí gana el giro. */
const PAN_DOMINANCE = 1.3;

/**
 * Decide qué hacen los dos dedos. En vertical cambian la forma (`shape` juntos,
 * `stretch` al pellizcar) y en horizontal el segundo parámetro o el ancho.
 */
export function lockTwoFinger(
  start: [Point, Point],
  now: [Point, Point],
  angleDelta: number
): TwoFingerMode | null {
  const [a0, b0] = start;
  const [a, b] = now;
  const startDistance = Math.hypot(b0.x - a0.x, b0.y - a0.y);
  const panX = (a.x + b.x - a0.x - b0.x) / 2;
  const panY = (a.y + b.y - a0.y - b0.y) / 2;
  const pan = Math.hypot(panX, panY);
  const radial = Math.abs(Math.hypot(b.x - a.x, b.y - a.y) - startDistance) / 2;
  const tangential = (Math.abs(angleDelta) * startDistance) / 2;

  if (Math.max(pan, radial, tangential) < TOUCH_SLOP) return null;
  if (pan > PAN_DOMINANCE * Math.max(radial, tangential)) {
    return Math.abs(panY) >= Math.abs(panX) ? 'shape' : 'second';
  }
  if (tangential > radial) return 'rotate';
  const isVertical = Math.abs(b0.y - a0.y) > Math.abs(b0.x - a0.x);
  return isVertical ? 'stretch' : 'pinch';
}

/** Mínimo (px) para agarrar un extremo, salvo que el tramo sea muy corto. */
const MIN_EDGE_ZONE = 28;

/** Parte del tramo que se toca: un cuarto por extremo y la mitad central. */
export function segmentZone(
  px: number,
  from: number,
  to: number
): 'xStart' | 'centre' | 'xEnd' {
  const width = to - from;
  const edge = Math.max(width / 4, Math.min(MIN_EDGE_ZONE, width / 3));
  if (px < from + edge) return 'xStart';
  return px > to - edge ? 'xEnd' : 'centre';
}

function findSpec(seg: SegmentDef, key: 'a' | 'b') {
  return SEGMENT_META[seg.kind].sliders.find((spec) => spec.key === key);
}

/** Parámetro tras recorrer `px` en su sentido positivo, o null si no lo tiene. */
export function slideParam(
  seg: SegmentDef,
  key: 'a' | 'b',
  px: number
): number | null {
  const spec = findSpec(seg, key);
  if (!spec) return null;
  const raw = seg[key] + (px / FULL_TRAVEL) * (spec.max - spec.min);
  return +clampFrom(raw, seg[key], spec).toFixed(2);
}

/** Acentúa (px > 0) o aplana la forma sin cambiarle el signo. */
export function stretchShape(seg: SegmentDef, px: number): number | null {
  const spec = findSpec(seg, 'a');
  if (!spec) return null;
  const sign = seg.a < 0 ? -1 : 1;
  const limit = Math.abs(sign < 0 ? spec.min : spec.max);
  const size = Math.abs(seg.a) + (px / FULL_TRAVEL) * limit;
  return +(sign * clamp(size, 0, limit)).toFixed(2);
}

/** Screen angle between two fingers, counter-clockwise positive. */
export function fingerAngle(a: Point, b: Point): number {
  return Math.atan2(a.y - b.y, b.x - a.x);
}

export function wrapAngle(angle: number): number {
  return Math.atan2(Math.sin(angle), Math.cos(angle));
}

/** Lo que cambia al girar: la inclinación si la tiene y, si no, la forma. */
export function rotationKey({ kind }: SegmentDef): 'a' | 'b' {
  return kind === 'parabola' ? 'b' : 'a';
}

/** Valor de `rotationKey` tras girar, o null si la función no tiene forma. */
export function rotateShape(
  seg: SegmentDef,
  angleDelta: number
): number | null {
  const key = rotationKey(seg);
  const spec = findSpec(seg, key);
  if (!spec) return null;
  const current = seg[key];

  if (seg.kind === 'line' || seg.kind === 'parabola') {
    // Es una pendiente: sigue el ángulo de los dedos, sin pasar de la vertical
    const limit = Math.PI / 2 - 0.01;
    const angle = clamp(Math.atan(current) + angleDelta, -limit, limit);
    return +clampFrom(Math.tan(angle), current, spec).toFixed(2);
  }
  const raw = current + (angleDelta / FULL_SWEEP) * (spec.max - spec.min);
  return +clamp(raw, spec.min, spec.max).toFixed(2);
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
    const k = clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / lengthSq, 0, 1);
    const distance = Math.hypot(p.x - a.x - k * dx, p.y - a.y - k * dy);
    if (distance < best.distance) {
      best = { distance, t: (i + k) / (line.length - 1) };
    }
  }
  return best;
}
