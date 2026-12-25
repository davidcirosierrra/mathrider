import { useEffect, useState } from 'react';
import * as THREE from 'three';
import { EQUATION_CANVAS, layoutEquation } from '../../core/relics';

const FAMILY = '"STIX Two Text", Georgia, serif';

const font = (scale = 1) =>
  `italic 700 ${EQUATION_CANVAS.font * scale}px ${FAMILY}`;

/** Trozo de ecuación en oro, con borde oscuro para leerlo sobre las losas. */
function paintEquation(source: string): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  const { glyphs, width } = layoutEquation(source, (text, scale) => {
    ctx.font = font(scale);
    return ctx.measureText(text).width;
  });
  canvas.width = width;
  canvas.height = EQUATION_CANVAS.height;

  const gold = ctx.createLinearGradient(0, 40, 0, 150);
  gold.addColorStop(0, '#fff7c2');
  gold.addColorStop(0.5, '#fcd34d');
  gold.addColorStop(1, '#f59e0b');
  ctx.lineJoin = 'round';
  for (const { text, x, y, scale } of glyphs) {
    ctx.font = font(scale);
    ctx.strokeStyle = '#1c0d04';
    ctx.lineWidth = EQUATION_CANVAS.outline;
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
  /** Tamaño del lienzo en px. */
  width: number;
  height: number;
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
      setTexture({ map, width: canvas.width, height: canvas.height });
    };
    void paint();
    return () => {
      isCancelled = true;
      map?.dispose();
    };
  }, [source]);

  return texture;
}
