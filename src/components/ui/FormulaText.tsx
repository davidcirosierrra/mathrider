import type { SegmentDef } from '../../core/piecewise';
import type { EditedField } from '../../store/editFeedback';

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

/** Fórmula de un tramo con lo que se está cambiando resaltado. */
export function FormulaText({
  text,
  field,
}: {
  text: string;
  field?: EditedField;
}) {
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

/** `x ∈ [a, b]`, con el extremo que se mueve resaltado. */
export function RangeText({
  segment: { xStart, xEnd },
  field,
}: {
  segment: SegmentDef;
  field?: EditedField;
}) {
  return (
    <>
      x ∈ [
      <RangeEnd
        value={xStart}
        active={field === 'xStart' || field === 'range'}
      />
      , <RangeEnd value={xEnd} active={field === 'xEnd' || field === 'range'} />
      ]
    </>
  );
}
