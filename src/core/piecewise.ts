import { clamp } from './math';
import { compileMathExpression, isMathEngineReady } from './mathEngine';

export type SegmentKind =
  'line' | 'sin' | 'cos' | 'parabola' | 'tanh' | 'gap' | 'custom';

export const MIN_SEGMENT_WIDTH = 0.8;

export interface SegmentDef {
  id: string;
  xStart: number;
  xEnd: number;
  /** Origin of the local curve; stays put when the ends move so the shape does too. */
  x0: number;
  kind: SegmentKind;
  /** Last shape used with each kind, restored when cycling back to it. */
  shapeMemory?: Partial<Record<SegmentKind, { a: number; b: number }>>;
  /** Primary shape parameter (slope, amplitude, curvature, or step height). */
  a: number;
  /** Secondary shape parameter (frequency, initial slope, or steepness). */
  b: number;
  /** Height of the curve at x0 (added to the expression when kind === 'custom'). */
  y0: number;
  /** Free-form expression used only when kind === 'custom'. */
  customExpr: string;
  /** Origin of the free-form expression: f(x - exprX0). */
  exprX0: number;
}

export interface SliderSpec {
  key: 'a' | 'b' | 'y0';
  label: string;
  min: number;
  max: number;
  step: number;
  decimals: number;
}

export interface SegmentKindMeta {
  kind: SegmentKind;
  label: string;
  shortLabel: string;
  defaultA: number;
  defaultB: number;
  sliders: SliderSpec[];
}

export const SEGMENT_META: Record<SegmentKind, SegmentKindMeta> = {
  line: {
    kind: 'line',
    label: 'Recta',
    shortLabel: 'm·x',
    defaultA: 0,
    defaultB: 0,
    sliders: [
      {
        key: 'a',
        label: 'Pendiente',
        min: -1.2,
        max: 1.2,
        step: 0.05,
        decimals: 2,
      },
    ],
  },
  sin: {
    kind: 'sin',
    label: 'Seno',
    shortLabel: 'sin',
    defaultA: 0.8,
    defaultB: 0.9,
    sliders: [
      {
        key: 'a',
        label: 'Amplitud',
        min: -2.5,
        max: 2.5,
        step: 0.1,
        decimals: 1,
      },
      {
        key: 'b',
        label: 'Frecuencia',
        min: 0.2,
        max: 2.5,
        step: 0.05,
        decimals: 2,
      },
    ],
  },
  cos: {
    kind: 'cos',
    label: 'Coseno',
    shortLabel: 'cos',
    defaultA: 0.9,
    defaultB: 0.9,
    sliders: [
      {
        key: 'a',
        label: 'Amplitud',
        min: -2.5,
        max: 2.5,
        step: 0.1,
        decimals: 1,
      },
      {
        key: 'b',
        label: 'Frecuencia',
        min: 0.2,
        max: 2.5,
        step: 0.05,
        decimals: 2,
      },
    ],
  },
  parabola: {
    kind: 'parabola',
    label: 'Parábola',
    shortLabel: 'x²',
    defaultA: 0.12,
    defaultB: -0.4,
    sliders: [
      {
        key: 'a',
        label: 'Curvatura',
        min: -0.35,
        max: 0.35,
        step: 0.02,
        decimals: 2,
      },
      {
        key: 'b',
        label: 'Inclinación',
        min: -1.4,
        max: 1.4,
        step: 0.05,
        decimals: 2,
      },
    ],
  },
  tanh: {
    kind: 'tanh',
    label: 'Tanh',
    shortLabel: 'tanh',
    defaultA: -1.2,
    defaultB: 0.8,
    sliders: [
      {
        key: 'a',
        label: 'Desnivel',
        min: -3.0,
        max: 3.0,
        step: 0.1,
        decimals: 1,
      },
      {
        key: 'b',
        label: 'Suavidad',
        min: 0.2,
        max: 2.5,
        step: 0.05,
        decimals: 2,
      },
    ],
  },
  gap: {
    kind: 'gap',
    label: 'Salto',
    shortLabel: 'Hueco',
    defaultA: 0,
    defaultB: 0,
    sliders: [],
  },
  custom: {
    kind: 'custom',
    label: 'Libre',
    shortLabel: 'f(x)',
    defaultA: 0,
    defaultB: 0,
    sliders: [],
  },
};

/** Cambia de función recordando la forma que tenía con cada una. */
export function changeKind(seg: SegmentDef, kind: SegmentKind): SegmentDef {
  const { defaultA, defaultB } = SEGMENT_META[kind];
  const shape = seg.shapeMemory?.[kind];
  return {
    ...seg,
    kind,
    a: shape?.a ?? defaultA,
    b: shape?.b ?? defaultB,
    shapeMemory: { ...seg.shapeMemory, [seg.kind]: { a: seg.a, b: seg.b } },
  };
}

/** Siguiente función al dar un doble toque; Libre queda fuera: hay que escribirla. */
export function nextKind(
  allowed: SegmentKind[],
  current: SegmentKind
): SegmentKind {
  const cycle: SegmentKind[] = allowed.filter((kind) => kind !== 'custom');
  return cycle[(cycle.indexOf(current) + 1) % cycle.length] ?? current;
}

export const HEIGHT_SLIDER: SliderSpec = {
  key: 'y0',
  label: 'Altura',
  min: -2.5,
  max: 7.5,
  step: 0.1,
  decimals: 1,
};

/** Recorta al rango, sin tirar de un valor que ya estuviera fuera. */
export function clampFrom(
  value: number,
  current: number,
  { min, max }: Pick<SliderSpec, 'min' | 'max'>
): number {
  return clamp(value, Math.min(min, current), Math.max(max, current));
}

export interface EvaluatedSegment {
  segment: SegmentDef;
  index: number;
  anchorY: number;
  endY: number;
  needsAnchorSlider: boolean;
  error: string | null;
  evaluate: (x: number) => number | null;
}

function evalLocalShape(seg: SegmentDef, u: number): number {
  switch (seg.kind) {
    case 'line':
      return seg.a * u;
    case 'sin':
      return seg.a * Math.sin(seg.b * u);
    case 'cos':
      return seg.a * (Math.cos(seg.b * u) - 1);
    case 'parabola':
      return seg.a * u * u + seg.b * u;
    case 'tanh':
      return seg.a * Math.tanh(seg.b * u);
    case 'gap':
    case 'custom':
      return 0;
  }
}

const getCentre = ({ xStart, xEnd }: SegmentDef) => (xStart + xEnd) / 2;

/**
 * La misma curva, con la recta o la parábola escrita desde el centro del
 * tramo. Las demás no se pueden escribir así sin cambiar de forma.
 */
export function recentre(seg: SegmentDef): SegmentDef {
  if (seg.kind !== 'line' && seg.kind !== 'parabola') return seg;
  const x0 = getCentre(seg);
  const u = x0 - seg.x0;
  return {
    ...seg,
    x0,
    y0: seg.y0 + evalLocalShape(seg, u),
    b: seg.kind === 'parabola' ? seg.b + 2 * seg.a * u : seg.b,
  };
}

/**
 * Cambia la forma sin que el centro del tramo cambie de altura, salvo que la
 * altura llegue a su tope. En la parábola, `b` es la inclinación en el centro.
 */
export function reshape(
  seg: SegmentDef,
  key: 'a' | 'b',
  value: number,
  shiftLimit = Infinity
): SegmentDef {
  const base = recentre(seg);
  if (base[key] === value) return seg;
  const next = { ...base, [key]: value };
  // Escritas desde el centro: ahí la forma vale 0 y la altura no depende de ella
  if (seg.kind === 'line' || seg.kind === 'parabola') return next;

  const centre = getCentre(seg);
  if (key === 'b' && (seg.kind === 'sin' || seg.kind === 'cos')) {
    // Misma fase en el centro: la onda se estira hacia los dos lados
    const phase = seg.b * (centre - seg.x0);
    const turns = Math.round(phase / (2 * Math.PI));
    const x0 = centre - (phase - turns * 2 * Math.PI) / value;
    next.x0 = clamp(x0, -shiftLimit, shiftLimit);
  }
  const height = seg.y0 + evalLocalShape(seg, centre - seg.x0);
  const y0 = height - evalLocalShape(next, centre - next.x0);
  return { ...next, y0: clampFrom(y0, seg.y0, HEIGHT_SLIDER) };
}

/** Una función Libre que no existe en ningún punto de su tramo. */
function domainError(
  { xStart, xEnd }: SegmentDef,
  evaluate: (x: number) => number | null
): string | null {
  const steps = 12;
  for (let i = 0; i <= steps; i++) {
    if (evaluate(xStart + ((xEnd - xStart) * i) / steps) !== null) return null;
  }
  return 'La función no existe entre los extremos de este tramo.';
}

function evaluateSegment(segment: SegmentDef, index: number): EvaluatedSegment {
  const { kind, xEnd, y0: anchorY } = segment;
  const base = { segment, index, anchorY };

  if (kind === 'gap') {
    return {
      ...base,
      endY: anchorY,
      needsAnchorSlider: false,
      error: null,
      evaluate: () => null,
    };
  }

  if (kind === 'custom') {
    const compiled = compileMathExpression(segment.customExpr);
    const evaluate = (x: number): number | null => {
      if (!compiled.ok) return anchorY;
      const value = compiled.evaluate(x - segment.exprX0);
      return Number.isFinite(value) ? value + anchorY : null;
    };
    return {
      ...base,
      endY: evaluate(xEnd) ?? anchorY,
      needsAnchorSlider: true,
      error: compiled.ok ? domainError(segment, evaluate) : compiled.error,
      evaluate,
    };
  }

  const evaluate = (x: number) =>
    anchorY + evalLocalShape(segment, x - segment.x0);
  return {
    ...base,
    endY: evaluate(xEnd),
    needsAnchorSlider: true,
    error: null,
    evaluate,
  };
}

const bySegment = new WeakMap<SegmentDef, EvaluatedSegment>();
const byBridge = new WeakMap<SegmentDef[], EvaluatedSegment[]>();

/**
 * Tramos listos para evaluar. Los tramos son inmutables, así que se recuerdan:
 * el mismo puente da la misma lista, y al editar un tramo los demás conservan
 * su objeto (y con él, su malla).
 */
export function evaluateSegments(segments: SegmentDef[]): EvaluatedSegment[] {
  const known = byBridge.get(segments);
  if (known) return known;
  // Lo calculado mientras se carga mathjs es provisional
  const isFinal = ({ kind }: SegmentDef) =>
    kind !== 'custom' || isMathEngineReady();
  const evaluated = segments.map((segment, index) => {
    const cached = bySegment.get(segment);
    if (cached?.index === index) return cached;
    const item = evaluateSegment(segment, index);
    if (isFinal(segment)) bySegment.set(segment, item);
    return item;
  });
  if (segments.every(isFinal)) byBridge.set(segments, evaluated);
  return evaluated;
}

/** Tramo que hay en x, o -1 si es un hueco entre tramos. */
export function findSegmentAt(segments: SegmentDef[], x: number): number {
  const last = segments.length - 1;
  return segments.findIndex(
    (seg, i) => x >= seg.xStart && (i === last ? x <= seg.xEnd : x < seg.xEnd)
  );
}

/** Tramo que hay en x. En una unión manda el de la derecha. */
export function findEvaluatedAt(
  evaluated: EvaluatedSegment[],
  x: number
): EvaluatedSegment | undefined {
  return evaluated.find(({ segment }, i) => {
    const isLast = i === evaluated.length - 1;
    return (
      x >= segment.xStart - 1e-6 &&
      (x < segment.xEnd || (isLast && x <= segment.xEnd + 1e-6))
    );
  });
}

export function evaluatePiecewiseAt(
  evaluated: EvaluatedSegment[],
  x: number
): number | null {
  return findEvaluatedAt(evaluated, x)?.evaluate(x) ?? null;
}

export function getFirstSegmentError(
  evaluated: EvaluatedSegment[]
): string | null {
  for (const item of evaluated) {
    if (item.error) return `Tramo ${item.index + 1}: ${item.error}`;
  }
  return null;
}

export function fmtSigned(n: number, decimals = 1): string {
  const fixed = Math.abs(n).toFixed(decimals);
  return n >= 0 ? `+ ${fixed}` : `- ${fixed}`;
}

/** Origen en x de la curva; la función Libre lleva el suyo, que empieza en 0. */
export function getOrigin(seg: SegmentDef): number {
  return seg.kind === 'custom' ? seg.exprX0 : seg.x0;
}

export function withOrigin(seg: SegmentDef, origin: number): SegmentDef {
  return seg.kind === 'custom'
    ? { ...seg, exprX0: origin }
    : { ...seg, x0: origin };
}

/** Margen para desplazar una curva fuera del dominio de la fase. */
const SHIFT_MARGIN = 4;

export function getShiftLimit([min, max]: [number, number]): number {
  return Math.max(Math.abs(min), Math.abs(max)) + SHIFT_MARGIN;
}

/** Desplazarla en x cambia algo: no es un hueco ni es plana. */
export function canShift(item: EvaluatedSegment): boolean {
  if (item.segment.kind === 'gap') return false;
  const { xStart, xEnd } = item.segment;
  const heights = Array.from({ length: 13 }, (_, i) =>
    item.evaluate(xStart + ((xEnd - xStart) * i) / 12)
  ).filter((y) => y !== null);
  return Math.max(...heights) - Math.min(...heights) > 0.01;
}

/** La variable x suelta, con o sin paréntesis, en una expresión libre. */
const FREE_X = /\(\s*x\s*\)|(?<![a-z_])x(?![a-z_\d(])/gi;

/** `x`, `x + 3.2` o `x - 1.0`. */
export function formatShift(seg: SegmentDef): string {
  const origin = getOrigin(seg);
  return Math.abs(origin) < 0.05 ? 'x' : `x ${fmtSigned(-origin)}`;
}

export function formatSegmentFormula(seg: SegmentDef, anchorY: number): string {
  const shift = formatShift(seg);
  const uLabel = shift === 'x' ? 'x' : `(${shift})`;

  switch (seg.kind) {
    case 'gap':
      return 'Hueco (sin puente · salto libre)';
    case 'custom':
      return `${(seg.customExpr || '0').replace(FREE_X, (x) => (x.toLowerCase() === 'x' ? uLabel : `(${shift})`))} ${fmtSigned(anchorY)}`;
    case 'line':
      if (Math.abs(seg.a) < 0.005) return `${anchorY.toFixed(1)}`;
      return `${seg.a.toFixed(2)}·${uLabel} ${fmtSigned(anchorY)}`;
    case 'sin':
      return `${seg.a.toFixed(1)}·sin(${seg.b.toFixed(2)}·${uLabel}) ${fmtSigned(anchorY)}`;
    case 'cos':
      return `${seg.a.toFixed(1)}·(cos(${seg.b.toFixed(2)}·${uLabel}) - 1) ${fmtSigned(anchorY)}`;
    case 'parabola':
      return `${seg.a.toFixed(2)}·${uLabel}² ${fmtSigned(seg.b, 2)}·${uLabel} ${fmtSigned(anchorY)}`;
    case 'tanh':
      return `${seg.a.toFixed(1)}·tanh(${seg.b.toFixed(2)}·${uLabel}) ${fmtSigned(anchorY)}`;
  }
}

export function createSegmentsForLevel(
  domain: [number, number],
  count: number,
  defaultStartY: number,
  presets?: Partial<
    Pick<SegmentDef, 'kind' | 'a' | 'b' | 'y0' | 'customExpr'>
  >[]
): SegmentDef[] {
  const [xMin, xMax] = domain;
  const width = (xMax - xMin) / count;
  const segments: SegmentDef[] = [];

  for (let i = 0; i < count; i++) {
    const xStart = +(xMin + i * width).toFixed(2);
    const xEnd = i === count - 1 ? xMax : +(xMin + (i + 1) * width).toFixed(2);
    const preset = presets?.[i];
    const kind: SegmentKind = preset?.kind ?? 'line';
    const meta = SEGMENT_META[kind];

    segments.push({
      id: `seg-${i + 1}`,
      xStart,
      xEnd,
      x0: xStart,
      kind,
      a: preset?.a ?? meta.defaultA,
      b: preset?.b ?? meta.defaultB,
      y0: preset?.y0 ?? +(defaultStartY - 0.35).toFixed(1),
      customExpr: preset?.customExpr ?? '0',
      exprX0: 0,
    });
  }

  return segments;
}
