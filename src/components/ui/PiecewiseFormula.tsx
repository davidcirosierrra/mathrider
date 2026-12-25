import { useText } from '../../i18n';
import {
  evaluateSegments,
  formatSegmentFormula,
  type SegmentDef,
} from '../../core/piecewise';
import { CurlyBrace } from './CurlyBrace';

/** Función a trozos de un puente, para leerla: resultado de un tiro y final. */
export function PiecewiseFormula({
  bridge,
  failedIndex = null,
  hasRanges = false,
}: {
  bridge: SegmentDef[];
  /** Tramo donde falló el orbe, en rojo. */
  failedIndex?: number | null;
  hasRanges?: boolean;
}) {
  const text = useText();
  return (
    <div
      className="flex items-center gap-2 text-left text-amber-100 italic"
      style={{ fontFamily: 'var(--font-math)' }}
    >
      <span className="shrink-0 text-amber-300">f(x) =</span>
      <span className="relative w-3 shrink-0 self-stretch text-amber-300">
        <CurlyBrace />
      </span>
      <span className="flex flex-col">
        {evaluateSegments(bridge).map(({ segment, index, anchorY }) => (
          <span
            key={segment.id}
            className={`flex items-baseline gap-3 whitespace-nowrap ${
              index === failedIndex ? 'text-red-400' : ''
            }`}
          >
            <span>
              {formatSegmentFormula(segment, anchorY, text.segment.gapFormula)}
            </span>
            {hasRanges && (
              <span className="text-[0.7em] font-normal not-italic opacity-80">
                x ∈ [{segment.xStart.toFixed(1)}, {segment.xEnd.toFixed(1)}]
              </span>
            )}
          </span>
        ))}
      </span>
    </div>
  );
}
