import { useMemo } from 'react';
import {
  buildEvaluatedSegments,
  formatSegmentFormula,
} from '../../core/piecewise';
import { useGameStore } from '../../store/gameStore';

export function PiecewiseBackdropFormula() {
  const segments = useGameStore((s) => s.segments);
  const selectedSegmentIndex = useGameStore((s) => s.selectedSegmentIndex);
  const activeRunSegmentIndex = useGameStore((s) => s.activeRunSegmentIndex);
  const status = useGameStore((s) => s.status);

  const evaluated = useMemo(() => buildEvaluatedSegments(segments), [segments]);

  return (
    <div
      className="pointer-events-none fixed top-11 left-1/2 z-10 flex -translate-x-1/2 items-center gap-2 select-none md:top-14 md:gap-3"
      style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
    >
      {/* Left "f(x) =" */}
      <div
        className="shrink-0 text-base font-bold italic text-amber-200/70 md:text-2xl"
        style={{
          textShadow:
            '0 0 14px rgba(245, 158, 11, 0.55), 0 2px 4px rgba(0, 0, 0, 0.9)',
        }}
      >
        f(x) =
      </div>

      {/* Curly piecewise brace */}
      <div className="relative w-3.5 shrink-0 self-stretch text-amber-300/65 md:w-4">
        <svg
          viewBox="0 0 18 100"
          preserveAspectRatio="none"
          className="absolute inset-0 h-full w-full"
          style={{
            filter:
              'drop-shadow(0 0 6px rgba(245, 158, 11, 0.5)) drop-shadow(0 2px 2px rgba(0,0,0,0.85))',
          }}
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

      {/* One line per segment */}
      <div className="flex flex-col gap-0.5 md:gap-1">
        {evaluated.map((item) => {
          const isRunningHere =
            status === 'running' && activeRunSegmentIndex === item.index;
          const isSelected = item.index === selectedSegmentIndex;

          const colorClass = isRunningHere
            ? 'text-yellow-200 scale-[1.03]'
            : isSelected
              ? 'text-cyan-200'
              : 'text-amber-100/55';

          const glowStyle = isRunningHere
            ? '0 0 14px rgba(251, 191, 36, 0.95), 0 0 26px rgba(245, 158, 11, 0.7), 0 2px 4px rgba(0,0,0,0.95)'
            : isSelected
              ? '0 0 12px rgba(56, 189, 248, 0.9), 0 0 22px rgba(14, 165, 233, 0.55), 0 2px 4px rgba(0,0,0,0.95)'
              : '0 0 10px rgba(245, 158, 11, 0.3), 0 2px 4px rgba(0,0,0,0.9)';

          return (
            <div
              key={item.segment.id}
              className={`flex items-baseline gap-2.5 text-left text-xs font-bold italic transition-all md:gap-4 md:text-base ${colorClass}`}
              style={{ textShadow: glowStyle }}
            >
              <span className="whitespace-nowrap">
                {formatSegmentFormula(item.segment, item.anchorY)}
              </span>
              <span className="text-[10px] font-normal not-italic opacity-80 md:text-xs">
                x ∈ [{item.segment.xStart.toFixed(1)},{' '}
                {item.segment.xEnd.toFixed(1)}]
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
