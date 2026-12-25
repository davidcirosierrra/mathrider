import * as THREE from 'three';
import {
  paintEngravedBronze,
  paintEulerRelic,
  paintGoalEmblem,
  paintHalo,
  paintOrbMist,
  paintStoneBridge,
  paintTempleStone,
} from '../ui/paintings';

export function createStoneBridgeTexture(): THREE.CanvasTexture {
  const texture = new THREE.CanvasTexture(paintStoneBridge());
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export function createAncientTempleStoneTexture(): THREE.CanvasTexture {
  const texture = new THREE.CanvasTexture(paintTempleStone());
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function paintRust(ctx: CanvasRenderingContext2D, size: number): void {
  ctx.fillStyle = '#a39d92';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 260; i++) {
    const x = (i * 97 + ((i * i) % 53)) % size;
    const y = (i * 61 + ((i * i) % 71)) % size;
    const r = 6 + (i % 7) * 5;
    const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
    const tone = ['132, 66, 28', '52, 38, 28', '176, 166, 148'][i % 3];
    grad.addColorStop(0, `rgba(${tone}, 0.5)`);
    grad.addColorStop(1, `rgba(${tone}, 0)`);
    ctx.fillStyle = grad;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
}

export function createRustedIronTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) paintRust(ctx, 256);

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export function createSawbladeTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    paintRust(ctx, 512);
    const ring = (radius: number, width: number, color: string) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.arc(256, 256, radius, 0, Math.PI * 2);
      ctx.stroke();
    };

    // Sharpened rim
    ring(236, 44, 'rgba(226, 218, 200, 0.6)');
    ring(204, 5, 'rgba(38, 24, 14, 0.8)');

    // Banda de hierro viejo: el bronce queda para la reliquia
    ring(150, 58, '#a89f8f');
    ring(180, 5, '#23262e');
    ring(120, 5, '#23262e');
    ctx.strokeStyle = '#3b2a1c';
    ctx.lineWidth = 5;
    for (let i = 0; i < 12; i++) {
      ctx.save();
      ctx.translate(256, 256);
      ctx.rotate((i / 12) * Math.PI * 2);
      ctx.beginPath();
      ctx.moveTo(150, -20);
      ctx.lineTo(168, 0);
      ctx.lineTo(150, 20);
      ctx.lineTo(132, 0);
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export function createOldWoodTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.fillStyle = '#8b7d68';
    ctx.fillRect(0, 0, 128, 512);
    for (let i = 0; i < 90; i++) {
      const x = (i * 37) % 128;
      const y = (i * 149) % 512;
      ctx.fillStyle =
        i % 3 === 0 ? 'rgba(226, 218, 204, 0.3)' : 'rgba(40, 32, 24, 0.36)';
      ctx.fillRect(x, y, 2 + (i % 3), 90 + (i % 5) * 40);
    }
    // Musgo en las vetas
    for (let i = 0; i < 40; i++) {
      ctx.fillStyle = 'rgba(66, 78, 38, 0.4)';
      ctx.fillRect(
        (i * 53) % 128,
        (i * 197) % 512,
        8 + (i % 4) * 5,
        5 + (i % 3) * 5
      );
    }
    // Iron straps
    for (const y of [70, 420]) {
      ctx.fillStyle = '#3a2c20';
      ctx.fillRect(0, y, 128, 26);
      ctx.fillStyle = '#9a7440';
      ctx.fillRect(24, y + 8, 10, 10);
      ctx.fillRect(94, y + 8, 10, 10);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export function createChainTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 192;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.strokeStyle = '#80684a';
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.ellipse(32, 66, 18, 52, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#5c4932';
    ctx.fillRect(25, 104, 14, 88);
    ctx.fillRect(25, 0, 14, 28);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export function createEngravedBronzeTexture(): THREE.CanvasTexture {
  const texture = new THREE.CanvasTexture(paintEngravedBronze());
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export function createEulerRelicTexture(): THREE.CanvasTexture {
  const texture = new THREE.CanvasTexture(paintEulerRelic());
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/** Resplandor redondo y haz que se apaga hacia arriba, en blanco. */
export function createGlowTexture(): {
  halo: THREE.CanvasTexture;
  beam: THREE.CanvasTexture;
} {
  const halo = new THREE.CanvasTexture(paintHalo());
  halo.colorSpace = THREE.SRGBColorSpace;
  const paint = (
    width: number,
    height: number,
    fill: (ctx: CanvasRenderingContext2D) => CanvasGradient
  ) => {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = fill(ctx);
      ctx.fillRect(0, 0, width, height);
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  };
  return {
    halo,
    beam: paint(4, 128, (ctx) => {
      const gradient = ctx.createLinearGradient(0, 128, 0, 0);
      gradient.addColorStop(0, 'rgba(255, 255, 255, 0.6)');
      gradient.addColorStop(0.4, 'rgba(255, 255, 255, 0.18)');
      gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
      return gradient;
    }),
  };
}

export function createGoalEmblemTexture(
  symbol: string,
  glowColor = '#f59e0b'
): THREE.CanvasTexture {
  const texture = new THREE.CanvasTexture(paintGoalEmblem(symbol, glowColor));
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export function createOrbMistTexture(tint = '#fbbf24'): THREE.CanvasTexture {
  const texture = new THREE.CanvasTexture(paintOrbMist(tint));
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createTileTexture(
  draw: (ctx: CanvasRenderingContext2D) => void
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) draw(ctx);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

const CONSTANTS = ['π', '∞', 'e', 'Σ', 'φ', '∫', 'i', 'Δ', '√2', 'λ', '∂', 'ζ'];
/** Lo que mide la tira de constantes, en baldosas de las demás franjas. */
export const CONSTANTS_TILES = 4;

function paintConstants(ctx: CanvasRenderingContext2D) {
  const { width, height } = ctx.canvas;
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#06262e';
  ctx.fillRect(0, 0, width, height);
  // Más luz hacia un lado: al moverse se nota hacia dónde corre
  const tile = width / CONSTANTS_TILES;
  for (let x = 0; x < width; x += tile) {
    const glow = ctx.createLinearGradient(x, 0, x + tile, 0);
    glow.addColorStop(0, 'rgba(34, 211, 238, 0)');
    glow.addColorStop(0.85, 'rgba(34, 211, 238, 0.5)');
    glow.addColorStop(1, 'rgba(34, 211, 238, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x, 0, tile, height);
  }

  ctx.font = 'italic 700 100px "STIX Two Text", Georgia, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#e6fdff';
  ctx.shadowColor = '#22d3ee';
  ctx.shadowBlur = 14;
  const step = width / CONSTANTS.length;
  CONSTANTS.forEach((symbol, i) => {
    // Al mismo alto todos y estrechos: el puente se ve casi de canto
    const box = ctx.measureText(symbol);
    const left = box.actualBoundingBoxLeft;
    const symbolWidth = left + box.actualBoundingBoxRight;
    const symbolHeight =
      box.actualBoundingBoxAscent + box.actualBoundingBoxDescent;
    const scaleY = (height * 0.74) / symbolHeight;
    const scaleX = Math.min(scaleY * 0.62, (step * 0.72) / symbolWidth);
    ctx.save();
    ctx.translate((i + 0.5) * step, height / 2);
    ctx.scale(scaleX, scaleY);
    ctx.fillText(
      symbol,
      left - symbolWidth / 2,
      box.actualBoundingBoxAscent - symbolHeight / 2
    );
    ctx.restore();
  });
}

/** Constantes y símbolos encendidos de las zonas de impulso. */
export function createConstantsTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 256;
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.repeat.x = 1 / CONSTANTS_TILES;
  // En el puente, v crece hacia la cámara: sin esto se leerían boca abajo
  texture.flipY = false;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 16;

  const ctx = canvas.getContext('2d');
  const paintWithFont = async () => {
    if (!ctx) return;
    paintConstants(ctx);
    // El lienzo no espera a la fuente: se repinta cuando llega
    await document.fonts.load(
      'italic 700 100px "STIX Two Text"',
      CONSTANTS.join('')
    );
    paintConstants(ctx);
    texture.needsUpdate = true;
  };
  void paintWithFont();
  return texture;
}

/** Resina de ámbar de las zonas pegajosas. */
export function createResinTexture(): THREE.CanvasTexture {
  return createTileTexture((ctx) => {
    ctx.fillStyle = '#b45309';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 34; i++) {
      const hash = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1;
      const hash2 = Math.abs(Math.sin(i * 78.233) * 12543.123) % 1;
      const radius = 8 + hash * 24;
      const x = radius + hash2 * (256 - 2 * radius);
      const y = ((i * 61) % 256) + hash * 6;
      const drop = ctx.createRadialGradient(
        x - radius * 0.3,
        y - radius * 0.3,
        1,
        x,
        y,
        radius
      );
      drop.addColorStop(0, '#fde68a');
      drop.addColorStop(0.35, '#f59e0b');
      drop.addColorStop(1, 'rgba(146, 64, 14, 0)');
      ctx.fillStyle = drop;
      ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    }
  });
}
