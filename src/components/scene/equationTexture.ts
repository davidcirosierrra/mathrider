import { useEffect, useState } from 'react';
import * as THREE from 'three';
import { parseEquation } from '../../core/equations';

const FONT_PX = 96;
const SCRIPT_SCALE = 0.62;
const PAD = 26;
const HEIGHT = 200;
const BASELINE = 128;
const SUP_RISE = 42;
const SUB_DROP = 24;
const FAMILY = '"STIX Two Text", Georgia, serif';

const font = (scale = 1) => `italic 700 ${FONT_PX * scale}px ${FAMILY}`;

interface Glyphs {
  text: string;
  x: number;
  y: number;
  scale: number;
}

/** Coloca cada texto; el subíndice y el exponente empiezan en el mismo sitio. */
function layout(ctx: CanvasRenderingContext2D, source: string) {
  const glyphs: Glyphs[] = [];
  const add = (text: string, x: number, y: number, scale: number) => {
    ctx.font = font(scale);
    glyphs.push({ text, x, y, scale });
    return x + ctx.measureText(text).width;
  };
  let x = PAD;
  for (const { text, sub, sup } of parseEquation(source)) {
    const end = add(text, x, BASELINE, 1);
    const subEnd = sub ? add(sub, end, BASELINE + SUB_DROP, SCRIPT_SCALE) : end;
    const supEnd = sup
      ? add(sup, end + 6, BASELINE - SUP_RISE, SCRIPT_SCALE)
      : end;
    x = Math.max(end, subEnd, supEnd);
  }
  return { glyphs, width: Math.ceil(x + PAD) };
}

/** Trozo de ecuación en oro, con borde oscuro para leerlo sobre las losas. */
function paintEquation(source: string): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  const { glyphs, width } = layout(ctx, source);
  canvas.width = width;
  canvas.height = HEIGHT;

  const gold = ctx.createLinearGradient(0, 40, 0, 150);
  gold.addColorStop(0, '#fff7c2');
  gold.addColorStop(0.5, '#fcd34d');
  gold.addColorStop(1, '#f59e0b');
  ctx.lineJoin = 'round';
  for (const { text, x, y, scale } of glyphs) {
    ctx.font = font(scale);
    ctx.strokeStyle = '#1c0d04';
    ctx.lineWidth = 16;
    ctx.strokeText(text, x, y);
  }
  ctx.fillStyle = gold;
  for (const { text, x, y, scale } of glyphs) {
    ctx.font = font(scale);
    ctx.fillText(text, x, y);
  }
  return canvas;
}

export interface EquationTexture {
  map: THREE.CanvasTexture;
  aspect: number;
}

/** Null hasta que llega la letra: el lienzo no la espera y saldría otra. */
export function useEquationTexture(source: string): EquationTexture | null {
  const [texture, setTexture] = useState<EquationTexture | null>(null);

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
      const canvas = paintEquation(source);
      map = new THREE.CanvasTexture(canvas);
      map.colorSpace = THREE.SRGBColorSpace;
      map.anisotropy = 4;
      setTexture({ map, aspect: canvas.width / canvas.height });
    };
    void paint();
    return () => {
      isCancelled = true;
      map?.dispose();
    };
  }, [source]);

  return texture;
}
