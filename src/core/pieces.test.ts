import { describe, expect, it } from 'vitest';
import { allowedKinds, nextPiece, piecesLeft, placePiece } from './pieces';
import { createSegmentsForLevel } from './piecewise';

const pieces = { sin: 1, line: 2, tanh: 1 };
const segments = createSegmentsForLevel([-6, 6], 3, 2, [
  { kind: 'line', a: 0.3 },
  { kind: 'line' },
  { kind: 'sin', a: 2 },
]);
const kinds = (list: typeof segments) => list.map(({ kind }) => kind);

describe('pieces', () => {
  it('lists the functions of a level and counts what is left', () => {
    expect(allowedKinds(pieces)).toEqual(['line', 'sin', 'tanh']);
    expect(piecesLeft(pieces, segments, 'tanh')).toBe(1);
    expect(piecesLeft(pieces, segments, 'sin')).toBe(0);
    expect(piecesLeft(pieces, segments, 'cos')).toBe(0);
  });

  it('places a spare piece without touching the other segments', () => {
    const placed = placePiece(pieces, segments, 0, 'tanh');
    expect(kinds(placed)).toEqual(['tanh', 'line', 'sin']);
    expect(placed[1]).toBe(segments[1]);
  });

  it('swaps with the nearest segment when there are none left', () => {
    const swapped = placePiece(pieces, segments, 1, 'sin');
    expect(kinds(swapped)).toEqual(['line', 'sin', 'line']);
    // Al deshacer el cambio, cada uno recupera su forma
    const back = placePiece(pieces, swapped, 2, 'sin');
    expect(back[2]).toMatchObject({ kind: 'sin', a: 2 });
  });

  it('ignores functions that the level does not give', () => {
    expect(placePiece(pieces, segments, 0, 'cos')).toBe(segments);
    expect(nextPiece(pieces, 'tanh')).toBe('line');
  });
});
