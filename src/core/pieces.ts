import {
  changeKind,
  nextKind,
  type SegmentDef,
  type SegmentKind,
} from './piecewise';

/** Cuántos tramos de cada función da una fase. */
export type Pieces = Partial<Record<SegmentKind, number>>;

const KIND_ORDER: SegmentKind[] = [
  'line',
  'sin',
  'cos',
  'parabola',
  'tanh',
  'gap',
  'custom',
];

export function allowedKinds(pieces: Pieces): SegmentKind[] {
  return KIND_ORDER.filter((kind) => (pieces[kind] ?? 0) > 0);
}

/** Piezas de una función que quedan por colocar. */
export function piecesLeft(
  pieces: Pieces,
  segments: SegmentDef[],
  kind: SegmentKind
): number {
  const used = segments.filter((seg) => seg.kind === kind).length;
  return Math.max(0, (pieces[kind] ?? 0) - used);
}

/**
 * Pone una función en un tramo. Si no quedan piezas, se la cambia al tramo más
 * cercano que la tenga: así siempre se puede probar otra combinación.
 */
export function placePiece(
  pieces: Pieces,
  segments: SegmentDef[],
  index: number,
  kind: SegmentKind
): SegmentDef[] {
  const target = segments[index];
  if (!target || target.kind === kind || !pieces[kind]) return segments;

  let donor = -1;
  if (piecesLeft(pieces, segments, kind) === 0) {
    segments.forEach((seg, i) => {
      const isCloser =
        donor < 0 || Math.abs(i - index) < Math.abs(donor - index);
      if (seg.kind === kind && isCloser) donor = i;
    });
  }
  return segments.map((seg, i) => {
    if (i === index) return changeKind(seg, kind);
    return i === donor ? changeKind(seg, target.kind) : seg;
  });
}

/** Función a la que pasa un tramo con el doble toque. */
export function nextPiece(pieces: Pieces, current: SegmentKind): SegmentKind {
  return nextKind(allowedKinds(pieces), current);
}
