import { useMemo } from 'react';
import {
  buildEvaluatedSegments,
  formatSegmentFormula,
} from '../../core/piecewise';
import { getLevelByIndex, type LevelDef } from '../../core/levels';
import { useEditFeedback, type EditedField } from '../../store/editFeedback';
import { useGameStore } from '../../store/gameStore';

/** Número de la fórmula que corresponde a cada parámetro editable. */
const FIELD_PATTERN: Partial<Record<EditedField, RegExp>> = {
  a: /^-?\d+\.\d+/,
  b: /(?<=\()\d+\.\d+(?=·)|[+-] \d+\.\d+(?=·)/,
  x0: /(?<![a-z])x(?: [+-] \d+\.\d+)?/,
  y0: /[+-]?\s?\d+\.\d+$/,
};

function Highlight({ children }: { children: string }) {
  return (
    <mark className="bg-yellow-300/25 text-yellow-200 outline outline-yellow-300/70">
      {children}
    </mark>
  );
}

function FormulaText({ text, field }: { text: string; field?: EditedField }) {
  const match = field && FIELD_PATTERN[field]?.exec(text);
  if (!match) return text;
  return (
    <>
      {text.slice(0, match.index)}
      <Highlight>{match[0]}</Highlight>
      {text.slice(match.index + match[0].length)}
    </>
  );
}

function RangeEnd({ value, active }: { value: number; active: boolean }) {
  const text = value.toFixed(1);
  return active ? <Highlight>{text}</Highlight> : text;
}

/** Lado libre de la zona baja: los muros colgantes taparían las ecuaciones. */
function getFreeSide(level: LevelDef): string {
  const wall = level.obstacles?.find((item) => item.kind === 'broken-wall');
  if (!wall) return 'left-1/2 -translate-x-1/2';
  return wall.x < 0 ? 'left-[45%]' : 'left-6';
}

/**
 * Función a trozos completa. En móvil (`isShort`) se pinta entre el fondo y la
 * escena 3D, como grabada en la pared; sube si se abre el panel de ajuste.
 */
export function PiecewiseBackdropFormula({
  isShort = false,
}: {
  isShort?: boolean;
}) {
  const segments = useGameStore((s) => s.segments);
  const selectedSegmentIndex = useGameStore((s) => s.selectedSegmentIndex);
  const activeRunSegmentIndex = useGameStore((s) => s.activeRunSegmentIndex);
  const status = useGameStore((s) => s.status);
  const edit = useEditFeedback((s) => s.edit);

  const currentLevelIndex = useGameStore((s) => s.currentLevelIndex);
  const level = getLevelByIndex(currentLevelIndex);

  const evaluated = useMemo(() => buildEvaluatedSegments(segments), [segments]);

  const lineSize = !isShort
    ? 'text-xs md:text-base'
    : segments.length > 3
      ? 'text-sm leading-snug md:text-base'
      : 'text-base leading-snug md:text-xl';

  return (
    <div
      className={`pointer-events-none flex w-max items-center gap-2 select-none md:gap-3 ${
        isShort
          ? `${getFreeSide(level)} absolute bottom-14 transition-[bottom] duration-200 group-has-[[data-adjust-open]]/game:bottom-29`
          : 'fixed top-11 left-1/2 z-10 -translate-x-1/2 md:top-14'
      }`}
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
          const field = edit?.index === item.index ? edit.field : undefined;

          const colorClass = isRunningHere
            ? 'text-yellow-200 scale-[1.03]'
            : isSelected
              ? 'text-cyan-200'
              : isShort
                ? 'text-amber-100/85'
                : 'text-amber-100/55';

          const glowStyle = isRunningHere
            ? '0 0 14px rgba(251, 191, 36, 0.95), 0 0 26px rgba(245, 158, 11, 0.7), 0 2px 4px rgba(0,0,0,0.95)'
            : isSelected
              ? '0 0 12px rgba(56, 189, 248, 0.9), 0 0 22px rgba(14, 165, 233, 0.55), 0 2px 4px rgba(0,0,0,0.95)'
              : '0 0 10px rgba(245, 158, 11, 0.3), 0 2px 4px rgba(0,0,0,0.9), 0 0 3px rgba(0,0,0,0.8)';

          return (
            <div
              key={item.segment.id}
              className={`flex items-baseline gap-2.5 text-left font-bold italic transition-all md:gap-4 ${lineSize} ${colorClass}`}
              style={{ textShadow: glowStyle }}
            >
              <span className="whitespace-nowrap">
                <FormulaText
                  text={formatSegmentFormula(item.segment, item.anchorY)}
                  field={field}
                />
              </span>
              <span className="text-[10px] font-normal whitespace-nowrap not-italic opacity-80 md:text-xs">
                x ∈ [
                <RangeEnd
                  value={item.segment.xStart}
                  active={field === 'xStart' || field === 'range'}
                />
                ,{' '}
                <RangeEnd
                  value={item.segment.xEnd}
                  active={field === 'xEnd' || field === 'range'}
                />
                ]
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
