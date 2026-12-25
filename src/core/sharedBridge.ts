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
import {
  MIN_SEGMENT_WIDTH,
  type SegmentDef,
  type SegmentKind,
} from './piecewise';

/** Un puente con su tiro, para mandarlo en un enlace. */
export interface SharedBridge {
  levelIndex: number;
  segments: SegmentDef[];
  launch: RunPhysics;
}

export const SHARE_PREFIX = '#p=';
const VERSION = 1;
/** Cada función viaja como su puesto en esta lista: solo se añade al final. */
const KIND_CODES: SegmentKind[] = [
  'line',
  'sin',
  'cos',
  'parabola',
  'tanh',
  'gap',
  'custom',
];
/** Los números van en milésimas, sin decimales. */
const SCALE = 1000;
/** Alturas, formas y orígenes de verdad se quedan muy por debajo. */
const MAX_VALUE = 60;
const MAX_EXPRESSION = 120;
/** Lo que se pierde al redondear a centésimas. */
const ROUNDING = 0.011;

/** Escribe números en los menos bytes posibles, para que el enlace sea corto. */
class ByteWriter {
  private readonly bytes: number[] = [];

  count(value: number): this {
    let rest = value;
    while (rest > 127) {
      this.bytes.push((rest % 128) + 128);
      rest = Math.floor(rest / 128);
    }
    this.bytes.push(rest);
    return this;
  }

  number(value: number): this {
    const whole = Math.round(value * SCALE);
    // Pares los positivos e impares los negativos: así los pequeños ocupan poco
    return this.count(whole >= 0 ? whole * 2 : -whole * 2 - 1);
  }

  text(value: string): this {
    const encoded = new TextEncoder().encode(value);
    this.count(encoded.length).bytes.push(...encoded);
    return this;
  }

  toBase64Url(): string {
    return btoa(String.fromCharCode(...this.bytes))
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');
  }
}

/** Lo contrario. Si faltan datos, lanza un error. */
class ByteReader {
  private readonly bytes: Uint8Array;
  private at = 0;

  constructor(code: string) {
    const raw = atob(code.replace(/-/g, '+').replace(/_/g, '/'));
    this.bytes = Uint8Array.from(raw, (char) => char.charCodeAt(0));
  }

  get isAtEnd(): boolean {
    return this.at === this.bytes.length;
  }

  count(): number {
    let value = 0;
    for (let unit = 1; ; unit *= 128) {
      const byte = this.bytes[this.at++];
      if (byte === undefined) throw new Error('Enlace cortado');
      value += (byte % 128) * unit;
      if (byte < 128) return value;
    }
  }

  number(): number {
    const count = this.count();
    return (count % 2 === 0 ? count / 2 : -(count + 1) / 2) / SCALE;
  }

  text(): string {
    const end = this.count() + this.at;
    if (end > this.bytes.length) throw new Error('Enlace cortado');
    const value = new TextDecoder().decode(this.bytes.slice(this.at, end));
    this.at = end;
    return value;
  }
}

/** Lo que va detrás de la dirección: no viaja al servidor. */
export function encodeSharedBridge({
  levelIndex,
  segments,
  launch: { speed, angle, gravity, restitution },
}: SharedBridge): string {
  const writer = new ByteWriter().count(VERSION).count(levelIndex + 1);
  for (const value of [speed, angle, gravity, restitution]) {
    writer.number(value);
  }
  for (const segment of segments) {
    const { kind, xStart, xEnd, x0, a, b, y0, customExpr, exprX0 } = segment;
    writer.count(KIND_CODES.indexOf(kind));
    for (const value of [xStart, xEnd, x0, a, b, y0]) writer.number(value);
    if (kind === 'custom') writer.text(customExpr).number(exprX0);
  }
  return SHARE_PREFIX + writer.toBase64Url();
}

const isBetween = (value: number, min: number, max: number) =>
  value >= min && value <= max;

const isSane = (value: number) => Math.abs(value) <= MAX_VALUE;

function readSegment(
  reader: ByteReader,
  index: number,
  { allowedKinds }: LevelDef
): SegmentDef | null {
  const kind = KIND_CODES[reader.count()];
  if (!kind || !allowedKinds.includes(kind)) return null;
  const segment: SegmentDef = {
    id: `seg-${index + 1}`,
    kind,
    xStart: reader.number(),
    xEnd: reader.number(),
    x0: reader.number(),
    a: reader.number(),
    b: reader.number(),
    y0: reader.number(),
    customExpr: kind === 'custom' ? reader.text() : '0',
    exprX0: kind === 'custom' ? reader.number() : 0,
  };
  const { xStart, xEnd, x0, a, b, y0, customExpr, exprX0 } = segment;
  const isValid =
    [xStart, xEnd, x0, a, b, y0, exprX0].every(isSane) &&
    customExpr.length <= MAX_EXPRESSION;
  return isValid ? segment : null;
}

function readSegments(
  reader: ByteReader,
  level: LevelDef
): SegmentDef[] | null {
  const [min, max] = getBridgeDomain(level);
  const segments: SegmentDef[] = [];
  let previousEnd = min;
  for (let index = 0; index < level.segmentCount; index++) {
    const segment = readSegment(reader, index, level);
    if (!segment) return null;
    // Uno detrás de otro y sin salirse: es lo único que deja hacer el editor
    const isTooThin =
      segment.xEnd - segment.xStart < MIN_SEGMENT_WIDTH - ROUNDING;
    if (isTooThin || segment.xStart < previousEnd - ROUNDING) return null;
    previousEnd = segment.xEnd;
    segments.push(segment);
  }
  return reader.isAtEnd && previousEnd <= max + ROUNDING ? segments : null;
}

/** En las primeras fases la gravedad y el rebote no se tocan: ahí, los suyos. */
function readLaunch(reader: ByteReader, level: LevelDef): RunPhysics | null {
  const speed = reader.number();
  const angle = reader.number();
  const gravity = reader.number();
  const restitution = reader.number();
  if (!isBetween(speed, MIN_SPEED, MAX_SPEED)) return null;
  if (Math.abs(angle) > MAX_LAUNCH_ANGLE + 1 / SCALE) return null;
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
    const reader = new ByteReader(hash.slice(SHARE_PREFIX.length));
    if (reader.count() !== VERSION) return null;
    const levelIndex = reader.count() - 1;
    const level = LEVELS[levelIndex];
    if (!level) return null;
    const launch = readLaunch(reader, level);
    const segments = launch && readSegments(reader, level);
    return segments ? { levelIndex, segments, launch } : null;
  } catch {
    return null;
  }
}
