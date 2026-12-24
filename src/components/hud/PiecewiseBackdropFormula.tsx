import { evaluateSegments, formatSegmentFormula } from '../../core/piecewise';
import { useEditFeedback, type EditedField } from '../../store/editFeedback';
import { useGameStore } from '../../store/gameStore';
import { CurlyBrace } from '../ui/CurlyBrace';
import { CentredFormula } from './CentredFormula';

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

/**
 * Función a trozos completa, siempre centrada: abajo en móvil (`isShort`), por
 * delante de la escena para que ningún muro la tape, y arriba en escritorio.
 */
export function PiecewiseBackdropFormula({
  isShort = false,
}: {
  isShort?: boolean;
}) {
  const segments = useGameStore((s) => s.segments);
  const selectedSegmentIndex = useGameStore((s) => s.selectedSegmentIndex);
  const activeRunSegmentIndex = useGameStore((s) => s.activeRunSegmentIndex);
  const levelIndex = useGameStore((s) => s.currentLevelIndex);
  const status = useGameStore((s) => s.status);
  const isMenuOpen = useGameStore((s) => s.isMenuOpen);
  const edit = useEditFeedback((s) => s.edit);

  // El resultado ya enseña la ecuación, y con el menú sobra
  if (isMenuOpen || status === 'won' || status === 'failed') return null;

  const evaluated = evaluateSegments(segments);

  const lineSize = !isShort
    ? 'text-xs md:text-base'
    : segments.length > 3
      ? 'text-sm leading-snug md:text-base'
      : 'text-base leading-snug md:text-xl';

  return (
    // Con otra fase se monta de nuevo: sale centrada, sin deslizarse
    <CentredFormula
      key={levelIndex}
      className={
        isShort
          ? 'absolute inset-x-[calc(104px+max(var(--safe-left),var(--safe-right)))] bottom-2 opacity-90'
          : 'fixed inset-x-24 top-11 z-10 md:top-14'
      }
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
        <CurlyBrace filter="drop-shadow(0 0 6px rgba(245, 158, 11, 0.5)) drop-shadow(0 2px 2px rgba(0,0,0,0.85))" />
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
    </CentredFormula>
  );
}
