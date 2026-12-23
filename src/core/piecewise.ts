import { compileMathExpression } from './mathEngine';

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
  max: 4.0,
  step: 0.1,
  decimals: 1,
};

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

export function buildEvaluatedSegments(
  segments: SegmentDef[]
): EvaluatedSegment[] {
  const result: EvaluatedSegment[] = [];

  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i]!;
    const needsAnchorSlider = seg.kind !== 'gap';
    const anchorY: number = seg.y0;

    if (seg.kind === 'gap') {
      result.push({
        segment: seg,
        index: i,
        anchorY,
        endY: anchorY,
        needsAnchorSlider: false,
        error: null,
        evaluate: () => null,
      });
      continue;
    }

    if (seg.kind === 'custom') {
      const compiled = compileMathExpression(seg.customExpr);
      const fn: ((x: number) => number) | null = compiled.ok
        ? compiled.evaluate
        : null;
      const evalFn = (x: number): number | null => {
        if (!fn) return anchorY;
        const val = fn(x - seg.exprX0);
        return Number.isFinite(val) ? val + anchorY : null;
      };
      const endVal = evalFn(seg.xEnd);
      const endY: number = endVal !== null ? endVal : anchorY;
      result.push({
        segment: seg,
        index: i,
        anchorY,
        endY,
        needsAnchorSlider,
        error: compiled.ok ? null : compiled.error,
        evaluate: evalFn,
      });
      continue;
    }

    const evalFn = (x: number): number => {
      const u = x - seg.x0;
      return anchorY + evalLocalShape(seg, u);
    };
    const endY = evalFn(seg.xEnd);
    result.push({
      segment: seg,
      index: i,
      anchorY,
      endY,
      needsAnchorSlider,
      error: null,
      evaluate: evalFn,
    });
  }

  return result;
}

export function evaluatePiecewiseAt(
  evaluated: EvaluatedSegment[],
  x: number
): number | null {
  for (let i = 0; i < evaluated.length; i++) {
    const item = evaluated[i]!;
    const isLast = i === evaluated.length - 1;
    if (
      x >= item.segment.xStart - 1e-6 &&
      (x < item.segment.xEnd || (isLast && x <= item.segment.xEnd + 1e-6))
    ) {
      return item.evaluate(x);
    }
  }
  return null;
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
      return `${(seg.customExpr || '0').replace(FREE_X, uLabel)} ${fmtSigned(anchorY)}`;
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
