import type { SegmentKind } from '../../core/piecewise';

const PATHS: Record<Exclude<SegmentKind, 'custom'>, string> = {
  line: 'M4 18 20 6',
  sin: 'M3 12c3-10 6-10 9 0s6 10 9 0',
  cos: 'M3 5c4 0 5 14 9 14s5-14 9-14',
  parabola: 'M4 5c4 18 12 18 16 0',
  tanh: 'M3 18c10 0 8-12 18-12',
  gap: 'M3 12h5M16 12h5M8 9v6M16 9v6',
};

/** Dibujo de cada función para los botones pequeños. */
export function KindIcon({ kind }: { kind: SegmentKind }) {
  if (kind === 'custom') {
    return <span className="font-serif text-xs font-bold italic">f(x)</span>;
  }
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-6 w-6"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d={PATHS[kind]} />
    </svg>
  );
}
