import { describeEquation, useText } from '../../i18n';
import type { CSSProperties } from 'react';
import {
  parseEquation,
  type FamousEquation as Equation,
} from '../../core/equations';

/** Un trozo, con sus exponentes y subíndices. */
export function EquationPart({ source }: { source: string }) {
  return (
    <span className="whitespace-pre">
      {parseEquation(source).map(({ text, sub, sup }, i) => (
        <span key={i}>
          {text}
          {(sub !== undefined || sup !== undefined) && (
            <span
              className={`inline-flex flex-col text-[0.65em] leading-none ${
                sub === undefined
                  ? 'align-[0.75em]'
                  : sup === undefined
                    ? 'align-[-0.35em]'
                    : 'align-middle'
              }`}
            >
              {sup !== undefined && <span>{sup}</span>}
              {sub !== undefined && <span>{sub}</span>}
            </span>
          )}
        </span>
      ))}
    </span>
  );
}

/** Ecuación famosa de una fase, con un hueco por cada trozo que falta. */
export function FamousEquation({
  equation,
  found,
  partClassName,
  className = '',
}: {
  equation: Equation;
  /** Qué trozos se tienen; sin él, está completa. */
  found?: boolean[];
  /** Clase de cada trozo que se tiene; su orden va en `--part`. */
  partClassName?: string;
  className?: string;
}) {
  const text = useText();
  const { parts } = equation;
  const isComplete = !found || parts.every((_, i) => found[i]);
  return (
    <span
      role="img"
      aria-label={describeEquation(text, equation, found)}
      className={`inline-flex items-baseline gap-[0.3em] font-bold whitespace-nowrap italic ${
        isComplete ? 'text-yellow-300' : 'text-amber-100'
      } ${className}`}
      style={{ fontFamily: 'var(--font-math)' }}
    >
      {parts.map((part, i) => (
        <span key={i}>
          {!found || found[i] ? (
            <span
              className={partClassName}
              style={{ '--part': i } as CSSProperties}
            >
              <EquationPart source={part} />
            </span>
          ) : (
            <span className="inline-block h-[0.9em] w-[0.8em] border-[1.5px] border-dashed border-amber-300/80" />
          )}
        </span>
      ))}
    </span>
  );
}
