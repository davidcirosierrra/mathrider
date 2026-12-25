import { describeEquation, useText } from '../../i18n';
import type { CSSProperties } from 'react';
import type { LevelDef } from '../../core/levels';
import { getTears } from '../../core/papyrus';
import { EquationPart } from './FamousEquation';

/** Lo que entra o sale un diente del corte, en em. */
const TEAR = 0.16;

/** Recorte con los mismos cortes que el fragmento de la escena. */
function getTornClip(levelNumber: number, index: number, count: number) {
  const { left, right } = getTears(levelNumber, index, count);
  const toY = (i: number) => `${((i / (left.length - 1)) * 100).toFixed(1)}%`;
  const inset = (offset: number) => `${((1 + offset) * TEAR).toFixed(3)}em`;
  return `polygon(${[
    ...left.map((offset, i) => `${inset(offset)} ${toY(i)}`),
    ...right
      .map((offset, i) => `calc(100% - ${inset(-offset)}) ${toY(i)}`)
      .toReversed(),
  ].join(', ')})`;
}

/**
 * Papiro de una fase: un fragmento por trozo encontrado y su silueta si falta.
 * Con todos, los cortes se juntan.
 */
export function PapyrusEquation({
  level,
  found,
  isLanding = false,
  className = '',
}: {
  level: LevelDef;
  found: boolean[];
  /** Marcador de la partida: cada trozo llega volando desde la escena. */
  isLanding?: boolean;
  className?: string;
}) {
  const text = useText();
  const { equation, number } = level;
  const { parts } = equation;
  const isWhole = parts.every((_, i) => found[i]);
  return (
    <span
      role="img"
      aria-label={describeEquation(text, equation, found)}
      className={`papyrus ${isWhole ? 'is-whole' : ''} ${
        isLanding ? 'is-landing' : ''
      } ${className}`}
      style={{ '--tear': `${TEAR}em` } as CSSProperties}
    >
      {parts.map((part, i) => {
        const clipPath = getTornClip(number, i, parts.length);
        return (
          <span
            key={i}
            className="papyrus-slot"
            data-landing={isLanding ? i : undefined}
          >
            {found[i] ? (
              <span className="papyrus-piece" style={{ clipPath }}>
                <EquationPart source={part} />
              </span>
            ) : (
              <span className="papyrus-gap" style={{ clipPath }} />
            )}
          </span>
        );
      })}
    </span>
  );
}
