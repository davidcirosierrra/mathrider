import type { CSSProperties } from 'react';
import {
  equationToText,
  parseEquation,
  type FamousEquation as Equation,
} from '../../core/equations';

function Part({ source }: { source: string }) {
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
  isLanding = false,
  partClassName = isLanding ? 'piece-landed' : undefined,
  className = '',
}: {
  equation: Equation;
  /** Qué trozos se tienen; sin él, está completa. */
  found?: boolean[];
  /** Marcador de la partida: cada trozo llega volando desde la escena. */
  isLanding?: boolean;
  /** Clase de cada trozo que se tiene; su orden va en `--part`. */
  partClassName?: string;
  className?: string;
}) {
  const { parts } = equation;
  const count = found ? found.filter(Boolean).length : parts.length;
  const isComplete = count === parts.length;
  return (
    <span
      role="img"
      aria-label={
        isComplete
          ? equationToText(equation)
          : `Ecuación: ${count} de ${parts.length} trozos`
      }
      className={`inline-flex items-baseline gap-[0.3em] font-bold whitespace-nowrap italic ${
        isComplete ? 'text-yellow-300' : 'text-amber-100'
      } ${className}`}
      style={{ fontFamily: 'var(--font-math)' }}
    >
      {parts.map((part, i) => (
        <span key={i} data-landing={isLanding ? i : undefined}>
          {!found || found[i] ? (
            <span
              className={partClassName}
              style={{ '--part': i } as CSSProperties}
            >
              <Part source={part} />
            </span>
          ) : (
            <span className="inline-block h-[0.9em] w-[0.8em] border-[1.5px] border-dashed border-amber-300/80" />
          )}
        </span>
      ))}
    </span>
  );
}
