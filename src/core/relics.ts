import { parseEquation } from './equations';
import type { LevelDef } from './levels';
import { MOBIUS_RADIUS } from './launchPad';

/** Medidas en px del lienzo en el que se pinta cada fragmento de papiro. */
export const PAPYRUS_CANVAS = {
  font: 96,
  height: 200,
  baseline: 130,
  /** Borde de arriba y de abajo de la hoja. */
  top: 22,
  bottom: 178,
  /** Lo que entra o sale un diente del corte. */
  tear: 13,
  /** Hueco alrededor de la hoja para el contorno y el canto. */
  bleed: 14,
  /** De la tinta al borde de la hoja. */
  margin: 28,
};
/** Un trozo de una sola letra no puede quedar en una tira. */
const MIN_INK = 104;
const SCRIPT_SCALE = 0.62;
const SUP_RISE = 42;
const SUB_DROP = 24;

/** Alto del lienzo en la escena y lo más ancho que puede salir un fragmento. */
const CANVAS_HEIGHT = 1.05;
const MAX_WIDTH = 2.75;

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
  const { bleed, tear, margin, baseline } = PAPYRUS_CANVAS;
  const pad = bleed + tear + margin;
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
  const spare = Math.max(0, MIN_INK - (x - pad));
  return {
    glyphs: glyphs.map((glyph) => ({ ...glyph, x: glyph.x + spare / 2 })),
    width: Math.ceil(x + spare + pad),
  };
}

/** Unidades de la escena por px del lienzo, antes de la escala de la fase. */
export function getPieceUnit(canvasWidth: number): number {
  return Math.min(
    CANVAS_HEIGHT / PAPYRUS_CANVAS.height,
    MAX_WIDTH / canvasWidth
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
 * Los fragmentos crecen en las fases largas para leerse igual. Depende de la fase y
 * no de la cámara: la zona de recogida crece con ellas y no puede cambiar de
 * una pantalla a otra.
 */
export function getRelicScale(level: LevelDef): number {
  return getPhoneDistance(level) / 11;
}

/** Zona de recogida: la hoja entera, que es lo que se ve. */
export function getRelicZone(
  level: LevelDef,
  index: number
): { halfWidth: number; halfHeight: number } {
  const { font, bleed, top, bottom } = PAPYRUS_CANVAS;
  const { width } = layoutEquation(
    level.equation.parts[index]!,
    (text, scale) =>
      [...text].reduce((sum, char) => sum + getAdvance(char), 0) * font * scale
  );
  const unit = getPieceUnit(width) * getRelicScale(level);
  return {
    halfWidth: (width / 2 - bleed) * unit,
    halfHeight: ((bottom - top) / 2) * unit,
  };
}

/** Si el orbe, en `x`, `y`, toca el fragmento. */
export function touchesRelic(
  level: LevelDef,
  index: number,
  x: number,
  y: number
): boolean {
  const [relicX, relicY] = level.collectibles[index]!;
  const { halfWidth, halfHeight } = getRelicZone(level, index);
  return (
    Math.hypot(
      Math.max(0, Math.abs(x - relicX) - halfWidth),
      Math.max(0, Math.abs(y - relicY) - halfHeight)
    ) < MOBIUS_RADIUS
  );
}
