import { distanceToPolyline, segmentZone, type Point } from './gestures';
import {
  getLaunchX,
  getLaunchY,
  getRingBase,
  getWeightAnchor,
} from './launchPad';
import type { LevelDef } from './levels';
import { clamp } from './math';
import {
  gravityToWeightDrop,
  hasPhysicsControls,
  restitutionToBounce,
} from './physicsControls';
import {
  canShift,
  evaluateSegments,
  type EvaluatedSegment,
  type SegmentDef,
} from './piecewise';
import { BRIDGE_WIDTH, TERRAIN_Y_MAX, TERRAIN_Y_MIN } from './terrainGeometry';

/** Px a los lados del puente que aún cuentan como su tramo extremo. */
const COLUMN_REACH = 28;
/** Margen (px) a favor del tramo elegido junto a una unión, y del orbe junto al puente. */
const SELECTED_BIAS = 8;
const ORB_BIAS = 8;
const MOBIUS_REACH = 38;
const WEIGHT_REACH = 34;
const RING_REACH = 34;
const BRIDGE_EDGES_Z = [-BRIDGE_WIDTH / 2, 0, BRIDGE_WIDTH / 2];

/** Paso entre la escena (plano z = 0) y los píxeles de pantalla. */
export interface GestureView {
  toScreen: (x: number, y: number, z?: number) => Point;
  toWorld: (p: Point) => Point | null;
}

/** Lo que hay en la escena que se pueda tocar. */
export interface GestureScene {
  level: LevelDef;
  segments: SegmentDef[];
  selectedSegmentIndex: number;
  physicsOpen: boolean;
  gravity: number;
  restitution: number;
}

/** Qué mueve el dedo al ir de lado: un extremo o la curva entera. */
export type Lateral = 'xStart' | 'xEnd' | 'x0';

export interface SegmentHit {
  index: number;
  lateral: Lateral;
}

export type Target =
  | { type: 'orb' }
  | { type: 'physics'; key: 'gravity' | 'restitution' }
  | ({ type: 'segment' } & SegmentHit);

function screenCurve(
  view: GestureView,
  item: EvaluatedSegment,
  z: number,
  from = -Infinity
): Point[] {
  const { xEnd } = item.segment;
  const xStart = Math.max(from, item.segment.xStart);
  return Array.from({ length: 25 }, (_, i) => {
    const x = xStart + ((xEnd - xStart) * i) / 24;
    const y = item.evaluate(x) ?? item.anchorY;
    return view.toScreen(x, clamp(y, TERRAIN_Y_MIN, TERRAIN_Y_MAX), z);
  });
}

/** Tramo sobre el que está el puntero, con precisión de `reach` px. */
export function pickNear(
  view: GestureView,
  { level, segments }: GestureScene,
  p: Point,
  reach: number
): { index: number; distance: number } | null {
  let best: { index: number; distance: number } | null = null;
  // Lo que queda bajo Möbius no cuenta: ahí se agarra el orbe
  const from = level.domain[0];
  for (const item of evaluateSegments(segments)) {
    for (const z of BRIDGE_EDGES_Z) {
      const curve = screenCurve(view, item, z, from);
      const { distance } = distanceToPolyline(p, curve);
      if (distance <= reach && (!best || distance < best.distance)) {
        best = { index: item.index, distance };
      }
    }
  }
  return best;
}

/** Tramo cuya franja vertical contiene el punto; en un hueco, el más cercano. */
export function pickColumn(
  view: GestureView,
  { segments, selectedSegmentIndex }: GestureScene,
  p: Point
): SegmentHit | null {
  let best: SegmentHit | null = null;
  let bestScore = Infinity;
  let left = Infinity;
  let right = -Infinity;
  for (const item of evaluateSegments(segments)) {
    const xs = screenCurve(view, item, 0).map((point) => point.x);
    const from = Math.min(...xs);
    const to = Math.max(...xs);
    left = Math.min(left, from);
    right = Math.max(right, to);
    const score =
      Math.max(from - p.x, p.x - to, 0) -
      (item.index === selectedSegmentIndex ? SELECTED_BIAS : 0);
    if (score >= bestScore) continue;
    bestScore = score;
    const zone = segmentZone(p.x, from, to);
    const nearestEnd = p.x > (from + to) / 2 ? 'xEnd' : 'xStart';
    best = {
      index: item.index,
      lateral: zone !== 'centre' ? zone : canShift(item) ? 'x0' : nearestEnd,
    };
  }
  const isOutside = p.x < left - COLUMN_REACH || p.x > right + COLUMN_REACH;
  return isOutside ? null : best;
}

/** Qué se agarra al poner el primer dedo. */
export function pickTarget(
  view: GestureView,
  scene: GestureScene,
  p: Point
): Target | null {
  const { level } = scene;
  const distanceTo = (x: number, y: number) => {
    const at = view.toScreen(x, y);
    return Math.hypot(at.x - p.x, at.y - p.y);
  };
  const launchX = getLaunchX(level);
  const orb = distanceTo(launchX, getLaunchY(level));
  const bridge = pickNear(view, scene, p, MOBIUS_REACH)?.distance ?? Infinity;

  let weight = Infinity;
  if (hasPhysicsControls(level)) {
    const { x, y } = getWeightAnchor(level);
    weight = distanceTo(x, y - gravityToWeightDrop(scene.gravity));
  }
  const ring = scene.physicsOpen
    ? distanceTo(
        launchX,
        getRingBase(level) + restitutionToBounce(scene.restitution)
      )
    : Infinity;

  if (ring <= RING_REACH && ring <= Math.min(orb, weight)) {
    return { type: 'physics', key: 'restitution' };
  }
  if (weight <= WEIGHT_REACH && weight <= orb && weight <= bridge) {
    return { type: 'physics', key: 'gravity' };
  }
  if (orb <= MOBIUS_REACH && orb <= bridge + ORB_BIAS) return { type: 'orb' };

  const hit = pickColumn(view, scene, p);
  return hit && { type: 'segment', ...hit };
}
