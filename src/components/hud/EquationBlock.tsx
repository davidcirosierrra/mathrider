import { useMemo } from 'react';
import {
  buildEvaluatedSegments,
  formatSegmentFormula,
} from '../../core/piecewise';
import { useGameStore } from '../../store/gameStore';

const TONES = {
  won: {
    title: 'ECUACIÓN GANADORA',
    box: 'border-yellow-600/80',
    heading: 'text-yellow-400',
    brace: 'text-yellow-400/80',
    line: 'text-amber-100',
    marked: 'text-amber-100',
  },
  failed: {
    title: 'ECUACIÓN DESCARTADA',
    box: 'border-red-900/80',
    heading: 'text-red-400/90',
    brace: 'text-red-400/65',
    line: 'text-amber-100/65 line-through decoration-red-500 decoration-2',
    marked: 'text-red-300 line-through decoration-red-500 decoration-2',
  },
};

/** Función a trozos usada en el tiro, para los diálogos de victoria y derrota. */
export function EquationBlock({ result }: { result: 'won' | 'failed' }) {
  const segments = useGameStore((s) => s.segments);
  const activeRunSegmentIndex = useGameStore((s) => s.activeRunSegmentIndex);
  const evaluated = useMemo(() => buildEvaluatedSegments(segments), [segments]);
  const tone = TONES[result];

  return (
    <div
      className={`relative my-2.5 border bg-[#120908] px-3 py-2 text-left sm:my-4 sm:py-3 short:my-1.5 short:py-1 ${tone.box}`}
    >
      <div
        className={`mb-1 text-center text-[9px] font-bold tracking-[0.2em] uppercase sm:text-[10px] ${tone.heading}`}
      >
        {tone.title}
      </div>
      <div
        className="flex items-center justify-center gap-2"
        style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
      >
        <span
          className={`shrink-0 text-xs font-bold italic sm:text-sm ${tone.heading}`}
        >
          f(x) =
        </span>
        <div className={`relative w-3 shrink-0 self-stretch ${tone.brace}`}>
          <svg
            viewBox="0 0 18 100"
            preserveAspectRatio="none"
            className="absolute inset-0 h-full w-full"
          >
            <path
              d="M 16 2 C 8 2, 8 12, 8 26 L 8 40 C 8 47, 5 50, 2 50 C 5 50, 8 53, 8 60 L 8 74 C 8 88, 8 98, 16 98"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
          </svg>
        </div>
        <div className="flex min-w-0 flex-col gap-0.5">
          {evaluated.map((item) => (
            <div
              key={item.segment.id}
              className={`flex flex-wrap items-baseline gap-x-2 text-[11px] font-bold italic sm:text-xs ${
                activeRunSegmentIndex === item.index ? tone.marked : tone.line
              }`}
            >
              <span className="whitespace-nowrap">
                {formatSegmentFormula(item.segment, item.anchorY)}
              </span>
              <span className="text-[9px] font-normal not-italic opacity-75 sm:text-[10px]">
                x ∈ [{item.segment.xStart.toFixed(1)},{' '}
                {item.segment.xEnd.toFixed(1)}]
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
