import { useEffect, useState } from 'react';
import * as THREE from 'three';
import { getTears, scatter, type Tear } from '../../core/papyrus';
import { layoutEquation, PAPYRUS_CANVAS } from '../../core/relics';

const FAMILY = '"STIX Two Text", Georgia, serif';
const INK = '#2a1406';
const OUTLINE = '#1c0d04';
/** Lado de la esquina enrollada de los dos fragmentos de fuera. */
const CURL = 32;
/** Más puntos que dientes: el borde de arriba y de abajo solo ondula. */
const WORN_STEP = 22;

const { top: TOP, bottom: BOTTOM, tear: TEAR, bleed: BLEED } = PAPYRUS_CANVAS;

const font = (scale = 1) =>
  `italic 700 ${PAPYRUS_CANVAS.font * scale}px ${FAMILY}`;

export interface Fragment {
  source: string;
  levelNumber: number;
  index: number;
  count: number;
}

/** Silueta de la hoja. La esquina enrollada se recorta y se pinta aparte. */
function traceSheet({ levelNumber, index, count }: Fragment, width: number) {
  const { left, right } = getTears(levelNumber, index, count);
  const [x0, x1] = [BLEED + TEAR, width - BLEED - TEAR];
  const toY = (tear: Tear, i: number) =>
    TOP + ((BOTTOM - TOP) * i) / (tear.length - 1);
  const worn = (step: number, side: number) =>
    (scatter(levelNumber * 31 + index * 7 + step * 3 + side) - 0.5) * 5;
  const steps = Math.floor((x1 - x0 - 2 * CURL) / WORN_STEP);
  const inner = Array.from(
    { length: Math.max(0, steps) },
    (_, i) => x0 + CURL + (i + 0.5) * WORN_STEP
  );

  const points: [number, number][] = [];
  left.forEach((offset, i) => {
    const y = toY(left, i);
    if (index === 0 && y > BOTTOM - CURL) return;
    points.push([x0 + offset * TEAR, y]);
  });
  if (index === 0) {
    points.push([x0, BOTTOM - CURL], [x0 + CURL, BOTTOM]);
  }
  inner.forEach((x, i) => points.push([x, BOTTOM + worn(i, 1)]));
  right.toReversed().forEach((offset, i) => {
    const y = toY(right, right.length - 1 - i);
    if (index === count - 1 && y < TOP + CURL) return;
    points.push([x1 + offset * TEAR, y]);
  });
  if (index === count - 1) points.push([x1, TOP + CURL], [x1 - CURL, TOP]);
  inner.toReversed().forEach((x, i) => points.push([x, TOP + worn(i, 2)]));

  const sheet = new Path2D();
  points.forEach(([x, y]) => sheet.lineTo(x, y));
  sheet.closePath();
  return { sheet, x0, x1 };
}

/** Esquina que se enrolla hacia delante, con su sombra sobre la hoja. */
function paintCurl(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  direction: 1 | -1
) {
  // `x`, `y` es la esquina que falta; el doblez cae hacia dentro de la hoja
  const [tipX, tipY] = [x + direction * CURL, y - direction * CURL];
  const flap = new Path2D();
  flap.moveTo(x, tipY);
  flap.quadraticCurveTo(tipX - direction * 3, tipY + direction * 3, tipX, y);
  flap.quadraticCurveTo(
    x + direction * CURL * 0.62,
    y - direction * CURL * 0.62,
    x,
    tipY
  );
  const roll = ctx.createLinearGradient(x, y, tipX, tipY);
  roll.addColorStop(0.35, '#8a5a26');
  roll.addColorStop(0.7, '#f7e7bd');
  roll.addColorStop(1, '#b98a4a');
  ctx.save();
  ctx.shadowColor = 'rgba(40, 18, 4, 0.6)';
  ctx.shadowBlur = 7;
  ctx.fillStyle = roll;
  ctx.fill(flap);
  ctx.restore();
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.5;
  ctx.stroke(flap);
}

/** Fibras cruzadas, manchas y borde quemado, dentro de la hoja. */
function paintSheet(
  ctx: CanvasRenderingContext2D,
  sheet: Path2D,
  width: number,
  seed: number
) {
  const { height } = PAPYRUS_CANVAS;
  ctx.save();
  ctx.clip(sheet);

  // La curva de la hoja va pintada: el centro se acerca a la luz
  const curve = ctx.createLinearGradient(0, 0, width, 0);
  curve.addColorStop(0, '#c99b58');
  curve.addColorStop(0.3, '#efd9a6');
  curve.addColorStop(0.55, '#f5e4b8');
  curve.addColorStop(1, '#c4924e');
  ctx.fillStyle = curve;
  ctx.fillRect(0, 0, width, height);

  const paintFibre = (i: number, isVertical: boolean) => {
    const at = scatter(seed + i * 1.7 + (isVertical ? 500 : 0));
    const isDark = scatter(seed + i * 2.3) > 0.45;
    // Las verticales, muy suaves: con las dos iguales parece una tela
    const strength = isVertical ? 0.4 : 1;
    ctx.fillStyle = isDark
      ? `rgba(122, 74, 28, ${0.13 * strength})`
      : `rgba(255, 247, 214, ${0.26 * strength})`;
    const thick = 1 + scatter(seed + i * 3.1) * 2;
    if (isVertical) ctx.fillRect(at * width, 0, thick, height);
    else ctx.fillRect(0, at * height, width, thick);
  };
  for (let i = 0; i < 44; i += 1) paintFibre(i, false);
  for (let i = 0; i < width / 11; i += 1) paintFibre(i, true);

  for (let i = 0; i < 4; i += 1) {
    const x = scatter(seed + i * 11) * width;
    const y = TOP + scatter(seed + i * 13) * (BOTTOM - TOP);
    const radius = 18 + scatter(seed + i * 19) * 34;
    const stain = ctx.createRadialGradient(x, y, 0, x, y, radius);
    stain.addColorStop(0, 'rgba(132, 78, 26, 0.26)');
    stain.addColorStop(0.8, 'rgba(132, 78, 26, 0.14)');
    stain.addColorStop(1, 'rgba(132, 78, 26, 0)');
    ctx.fillStyle = stain;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }

  for (const [size, alpha] of [
    [34, 0.14],
    [22, 0.22],
    [12, 0.4],
  ] as const) {
    ctx.strokeStyle = `rgba(104, 50, 12, ${alpha})`;
    ctx.lineWidth = size;
    ctx.stroke(sheet);
  }
  ctx.restore();
}

/** Fragmento de papiro con su trozo de ecuación en tinta. */
function paintPapyrus(fragment: Fragment): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  const { glyphs, width } = layoutEquation(fragment.source, (text, scale) => {
    ctx.font = font(scale);
    return ctx.measureText(text).width;
  });
  canvas.width = width;
  canvas.height = PAPYRUS_CANVAS.height;
  const { index, count, levelNumber } = fragment;
  const { sheet, x0, x1 } = traceSheet(fragment, width);

  // Canto de la hoja, asomando por debajo, y contorno como el de las trampas
  ctx.lineJoin = 'round';
  ctx.strokeStyle = OUTLINE;
  ctx.fillStyle = '#7d4e20';
  ctx.lineWidth = 9;
  ctx.save();
  ctx.translate(2, 6);
  ctx.stroke(sheet);
  ctx.fill(sheet);
  ctx.restore();
  ctx.stroke(sheet);
  paintSheet(ctx, sheet, width, levelNumber * 100 + index * 10);

  ctx.fillStyle = INK;
  for (const { text, x, y, scale } of glyphs) {
    ctx.font = font(scale);
    ctx.fillText(text, x, y);
  }
  if (index === 0) paintCurl(ctx, x0, BOTTOM, 1);
  if (index === count - 1) paintCurl(ctx, x1, TOP, -1);
  return canvas;
}

export interface PapyrusTexture {
  map: THREE.CanvasTexture;
  /** Tamaño del lienzo en px. */
  width: number;
  height: number;
}

/** Null hasta que llega la letra: el lienzo no la espera y saldría otra. */
export function usePapyrusTexture({
  source,
  levelNumber,
  index,
  count,
}: Fragment): PapyrusTexture | null {
  const [texture, setTexture] = useState<PapyrusTexture | null>(null);

  useEffect(() => {
    let isCancelled = false;
    let map: THREE.CanvasTexture | null = null;
    const paint = async () => {
      try {
        await document.fonts.load(font(), source);
      } catch {
        // Sin la letra propia se pinta con la del sistema
      }
      if (isCancelled) return;
      const canvas = paintPapyrus({ source, levelNumber, index, count });
      map = new THREE.CanvasTexture(canvas);
      map.colorSpace = THREE.SRGBColorSpace;
      map.anisotropy = 4;
      setTexture({ map, width: canvas.width, height: canvas.height });
    };
    void paint();
    return () => {
      isCancelled = true;
      map?.dispose();
    };
  }, [source, levelNumber, index, count]);

  return texture;
}
