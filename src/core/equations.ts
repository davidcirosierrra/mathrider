/** Ecuación famosa de una fase, partida en un trozo por reliquia. */
export interface FamousEquation {
  name: string;
  /** Para qué sirve, en una frase; sale en los créditos. */
  use: string;
  /**
   * De izquierda a derecha, como están las reliquias en la fase. Subíndices y
   * exponentes van como en LaTeX, siempre con llaves: `z_{n}^{2}`.
   */
  parts: string[];
}

/** Texto seguido con el subíndice y el exponente que cuelgan de él. */
export interface EquationRun {
  text: string;
  sub?: string;
  sup?: string;
}

const RUN = /([^_^]*)(?:_\{([^}]*)\})?(?:\^\{([^}]*)\})?/g;

export function parseEquation(source: string): EquationRun[] {
  return [...source.matchAll(RUN)]
    .filter(([match]) => match !== '')
    .map(([, text = '', sub, sup]) => ({ text, sub, sup }));
}

/** La ecuación en una línea de texto, para lectores de pantalla. */
export function equationToText({ parts }: FamousEquation): string {
  return parts.join(' ').replace(/[{}]/g, '');
}

/** Texto para lectores de pantalla: la ecuación solo se dice entera. */
export function describeEquation(
  equation: FamousEquation,
  found?: boolean[]
): string {
  const { parts } = equation;
  const count = parts.filter((_, i) => !found || found[i]).length;
  return count === parts.length
    ? equationToText(equation)
    : `Ecuación: ${count} de ${parts.length} trozos`;
}
