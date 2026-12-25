import { getBridgeDomain } from './launchPad';
import { LEVELS, type LevelDef } from './levels';
import {
  hasGravityControl,
  hasPhysicsControls,
  MAX_GRAVITY,
  MAX_LAUNCH_ANGLE,
  MAX_RESTITUTION,
  MAX_SPEED,
  MIN_GRAVITY,
  MIN_SPEED,
  type RunPhysics,
} from './physicsControls';
import { MIN_SEGMENT_WIDTH, type SegmentDef } from './piecewise';

/** Un puente con su tiro, para mandarlo en un enlace. */
export interface SharedBridge {
  levelIndex: number;
  segments: SegmentDef[];
  launch: RunPhysics;
}

export const SHARE_PREFIX = '#puente=';
const VERSION = 1;
/** Alturas, formas y orígenes de verdad se quedan muy por debajo. */
const MAX_VALUE = 60;
const MAX_EXPRESSION = 120;
/** Lo que se pierde al redondear a centésimas. */
const ROUNDING = 0.011;

const round = (value: number) => +value.toFixed(3);

function toBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text);
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

function fromBase64Url(code: string): string {
  const raw = atob(code.replace(/-/g, '+').replace(/_/g, '/'));
  return new TextDecoder().decode(
    Uint8Array.from(raw, (char) => char.charCodeAt(0))
  );
}

/** Lo que va detrás de la dirección: no viaja al servidor. */
export function encodeSharedBridge({
  levelIndex,
  segments,
  launch: { speed, angle, gravity, restitution },
}: SharedBridge): string {
  const data = [
    VERSION,
    LEVELS[levelIndex]!.id,
    [speed, angle, gravity, restitution].map(round),
    segments.map(({ kind, xStart, xEnd, x0, a, b, y0, customExpr, exprX0 }) => [
      kind,
      ...[xStart, xEnd, x0, a, b, y0].map(round),
      ...(kind === 'custom' ? [customExpr, round(exprX0)] : []),
    ]),
  ];
  return SHARE_PREFIX + toBase64Url(JSON.stringify(data));
}

const isBetween = (value: unknown, min: number, max: number): value is number =>
  typeof value === 'number' && value >= min && value <= max;

function readSegment(
  value: unknown,
  index: number,
  { allowedKinds }: LevelDef
): SegmentDef | null {
  if (!Array.isArray(value)) return null;
  const [kind, ...rest] = value as unknown[];
  const known = allowedKinds.find((allowed) => allowed === kind);
  const numbers = rest.slice(0, 6);
  if (!known || numbers.length < 6) return null;
  if (!numbers.every((n) => isBetween(n, -MAX_VALUE, MAX_VALUE))) return null;
  const [xStart, xEnd, x0, a, b, y0] = numbers;
  const [customExpr = '0', exprX0 = 0] = rest.slice(6);
  if (typeof customExpr !== 'string' || customExpr.length > MAX_EXPRESSION) {
    return null;
  }
  if (!isBetween(exprX0, -MAX_VALUE, MAX_VALUE)) return null;
  return {
    id: `seg-${index + 1}`,
    kind: known,
    xStart: xStart!,
    xEnd: xEnd!,
    x0: x0!,
    a: a!,
    b: b!,
    y0: y0!,
    customExpr,
    exprX0,
  };
}

function readSegments(value: unknown, level: LevelDef): SegmentDef[] | null {
  if (!Array.isArray(value) || value.length !== level.segmentCount) return null;
  const [min, max] = getBridgeDomain(level);
  const segments: SegmentDef[] = [];
  let previousEnd = min;
  for (const [index, entry] of value.entries()) {
    const segment = readSegment(entry, index, level);
    if (!segment) return null;
    // Uno detrás de otro y sin salirse: es lo único que deja hacer el editor
    const isTooThin =
      segment.xEnd - segment.xStart < MIN_SEGMENT_WIDTH - ROUNDING;
    if (isTooThin || segment.xStart < previousEnd - ROUNDING) return null;
    previousEnd = segment.xEnd;
    segments.push(segment);
  }
  return previousEnd <= max + ROUNDING ? segments : null;
}

/** En las primeras fases la gravedad y el rebote no se tocan: ahí, los suyos. */
function readLaunch(value: unknown, level: LevelDef): RunPhysics | null {
  if (!Array.isArray(value)) return null;
  const [speed, angle, gravity, restitution] = value as unknown[];
  if (!isBetween(speed, MIN_SPEED, MAX_SPEED)) return null;
  if (!isBetween(angle, -MAX_LAUNCH_ANGLE - 0.001, MAX_LAUNCH_ANGLE + 0.001)) {
    return null;
  }
  const defaults = level.defaultPhysics;
  return {
    speed,
    angle,
    gravity:
      hasGravityControl(level) && isBetween(gravity, MIN_GRAVITY, MAX_GRAVITY)
        ? gravity
        : defaults.gravity,
    restitution:
      hasPhysicsControls(level) && isBetween(restitution, 0, MAX_RESTITUTION)
        ? restitution
        : defaults.restitution,
  };
}

/** Null si el enlace no trae un puente o no es de los que se pueden hacer. */
export function decodeSharedBridge(hash: string): SharedBridge | null {
  if (!hash.startsWith(SHARE_PREFIX)) return null;
  try {
    const data: unknown = JSON.parse(
      fromBase64Url(hash.slice(SHARE_PREFIX.length))
    );
    if (!Array.isArray(data) || data[0] !== VERSION) return null;
    const [, id, launchData, segmentData] = data as unknown[];
    const levelIndex = LEVELS.findIndex((level) => level.id === id);
    const level = LEVELS[levelIndex];
    if (!level) return null;
    const segments = readSegments(segmentData, level);
    const launch = readLaunch(launchData, level);
    return segments && launch ? { levelIndex, segments, launch } : null;
  } catch {
    return null;
  }
}
