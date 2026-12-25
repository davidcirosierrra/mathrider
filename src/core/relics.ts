import { parseEquation } from './equations';
import type { LevelDef } from './levels';
import { MOBIUS_RADIUS } from './launchPad';
import { RELIC_RADIUS } from './world';

/** Medidas en px del lienzo en el que se pinta cada trozo. */
export const EQUATION_CANVAS = {
  font: 96,
  pad: 26,
  height: 200,
  baseline: 128,
  outline: 16,
};
const SCRIPT_SCALE = 0.62;
const SUP_RISE = 42;
const SUB_DROP = 24;

/** Alto del lienzo en la escena y lo más ancho que puede salir un trozo. */
const TEXT_HEIGHT = 1.15;
const MAX_TEXT_WIDTH = 2.6;

export interface Glyphs {
  text: string;
  x: number;
  y: number;
  scale: number;
}

/** Coloca cada texto; el subíndice y el exponente empiezan en el mismo sitio. */
export function layoutEquation(
  source: string,
  measure: (text: string, scale: number) => number
): { glyphs: Glyphs[]; width: number } {
  const { pad, baseline } = EQUATION_CANVAS;
  const glyphs: Glyphs[] = [];
  const add = (text: string, x: number, y: number, scale: number) => {
    glyphs.push({ text, x, y, scale });
    return x + measure(text, scale);
  };
  let x = pad;
  for (const { text, sub, sup } of parseEquation(source)) {
    const end = add(text, x, baseline, 1);
    const subEnd = sub ? add(sub, end, baseline + SUB_DROP, SCRIPT_SCALE) : end;
    const supEnd = sup
      ? add(sup, end + 6, baseline - SUP_RISE, SCRIPT_SCALE)
      : end;
    x = Math.max(end, subEnd, supEnd);
  }
  return { glyphs, width: Math.ceil(x + pad) };
}

/** Unidades de la escena por px del lienzo, antes de la escala de la fase. */
export function getPieceUnit(canvasWidth: number): number {
  return Math.min(
    TEXT_HEIGHT / EQUATION_CANVAS.height,
    MAX_TEXT_WIDTH / canvasWidth
  );
}

/**
 * Ancho de cada letra respecto al cuerpo, en STIX Two Text negrita cursiva. Va
 * apuntado porque medirlo al jugar daría una zona distinta en cada móvil.
 */
const ADVANCES: Record<string, number> = Object.fromEntries(
  (
    [
      [0.22, ' '],
      [0.27, '∫'],
      [0.32, 'il'],
      [0.41, '()/'],
      [0.45, 'screz'],
      [0.5, '0126xyẋ'],
      [0.56, 'odσ'],
      [0.61, 'nπF'],
      [0.65, 'ΣE'],
      [0.74, '+=−∞G'],
      [0.88, 'm'],
      [1, '→'],
    ] as const
  ).flatMap(([width, letters]) => [...letters].map((char) => [char, width]))
);

export function getAdvance(char: string): number {
  const advance = ADVANCES[char];
  if (advance === undefined) throw new Error(`Falta el ancho de «${char}»`);
  return advance;
}

/** Lo que se aleja la cámara en un móvil al encuadrar la fase. */
function getPhoneDistance({ domain, goalY }: LevelDef): number {
  return Math.max(12.2, (domain[1] - domain[0] + 8) / 1.58, (goalY + 9) / 0.73);
}

/**
 * Las letras crecen en las fases largas para leerse igual. Depende de la fase y
 * no de la cámara: la zona de recogida crece con ellas y no puede cambiar de
 * una pantalla a otra.
 */
export function getRelicScale(level: LevelDef): number {
  return getPhoneDistance(level) / 11;
}

/**
 * Zona de recogida de un trozo: una cápsula tumbada que cubre todas las letras.
 * `halfLength` va del centro de la cápsula al de cada extremo.
 */
export function getRelicZone(
  level: LevelDef,
  index: number
): { halfLength: number; radius: number } {
  const { font, pad, outline } = EQUATION_CANVAS;
  const { width } = layoutEquation(
    level.equation.parts[index]!,
    (text, scale) =>
      [...text].reduce((sum, char) => sum + getAdvance(char), 0) * font * scale
  );
  const halfText =
    (width / 2 - pad + outline / 2) *
    getPieceUnit(width) *
    getRelicScale(level);
  return {
    halfLength: Math.max(0, halfText - RELIC_RADIUS),
    radius: RELIC_RADIUS,
  };
}

/** Si el orbe, en `x`, `y`, toca el trozo. */
export function touchesRelic(
  level: LevelDef,
  index: number,
  x: number,
  y: number
): boolean {
  const [relicX, relicY] = level.collectibles[index]!;
  const { halfLength, radius } = getRelicZone(level, index);
  const beyond = Math.max(0, Math.abs(x - relicX) - halfLength);
  return Math.hypot(beyond, y - relicY) < MOBIUS_RADIUS + radius;
}
