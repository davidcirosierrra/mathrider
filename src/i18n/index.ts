import { equationToText, type FamousEquation } from '../core/equations';
import type { LevelDef } from '../core/levels';
import type { EquationError } from '../core/mathEngine';
import type { SegmentError } from '../core/piecewise';
import { useGameStore } from '../store/gameStore';
import { en } from './en';
import { es, type Messages } from './es';
import { eu } from './eu';
import type { Language } from './languages';

export type { Messages };

export const MESSAGES: Record<Language, Messages> = { es, eu, en };

/** Textos en el idioma elegido. */
export function useText(): Messages {
  return MESSAGES[useGameStore((s) => s.language)];
}

export type StageText = Messages['stages'][keyof Messages['stages']];

/** Un test comprueba que ninguna fase se queda sin textos. */
export function getStageText(text: Messages, { id }: LevelDef): StageText {
  return text.stages[id as keyof Messages['stages']];
}

function explain(text: Messages, { code, detail = '' }: EquationError): string {
  const message = text.errors[code];
  return typeof message === 'string' ? message : message(detail);
}

export function explainSegmentError(
  text: Messages,
  { index, error }: SegmentError
): string {
  return text.errors.inSegment(index + 1, explain(text, error));
}

/** Para lectores de pantalla: la ecuación solo se dice entera. */
export function describeEquation(
  text: Messages,
  equation: FamousEquation,
  found?: boolean[]
): string {
  const { parts } = equation;
  const count = parts.filter((_, i) => !found || found[i]).length;
  return count === parts.length
    ? equationToText(equation)
    : text.common.piecesOf(count, parts.length);
}
