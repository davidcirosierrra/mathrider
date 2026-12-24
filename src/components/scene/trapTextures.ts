import * as THREE from 'three';
import type { WorldId } from '../../core/levels';

/** Lo que ha crecido sobre las trampas de cada mundo. */
interface Growth {
  moss: string[];
  leaf: string[];
  stem: string;
  /** Hojas por liana: 0 son raíces peladas. */
  leafiness: number;
  /** Humedad u hollín que chorrea por la piedra. */
  stain: string;
  ember?: string;
}

const GROWTH: Record<WorldId, Growth> = {
  'sine-temple': {
    moss: ['#4d5a2a', '#66713a', '#38431f'],
    leaf: ['#5f7034', '#7b8a45', '#47562a'],
    stem: '#3a3a20',
    leafiness: 0.8,
    stain: '36, 28, 18',
  },
  'fractal-jungle': {
    moss: ['#4c6b2a', '#6d8c38', '#33501f'],
    leaf: ['#5f8a34', '#86ab48', '#3f6627'],
    stem: '#2f4220',
    leafiness: 1,
    stain: '22, 34, 20',
  },
  'gravity-chamber': {
    moss: ['#6b5426', '#8a6d34', '#4a3818'],
    leaf: ['#8a6a30', '#a98743', '#664c20'],
    stem: '#5a4020',
    leafiness: 0.25,
    stain: '34, 20, 8',
  },
  'infinite-bridge': {
    moss: ['#2f5f58', '#47807a', '#20443f'],
    leaf: ['#3f7c70', '#62a295', '#2b5a52'],
    stem: '#21423e',
    leafiness: 0.7,
    stain: '14, 34, 38',
  },
  'chaos-ruins': {
    moss: ['#2b211d', '#3d2f28', '#1b1412'],
    leaf: ['#3b2c26', '#54403a', '#251b18'],
    stem: '#1f1613',
    leafiness: 0.1,
    stain: '14, 8, 8',
    ember: '#d98a3a',
  },
};

/** Azar repetible: la misma trampa sale siempre igual. */
function createRandom(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const pick = <T>(items: T[], random: () => number): T =>
  items[Math.floor(random() * items.length)]!;

function createTexture(
  width: number,
  height: number,
  paint: (ctx: CanvasRenderingContext2D) => void
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (ctx) paint(ctx);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

const PX = 200;
/** El lienzo: cara de frente, cara de lado y, debajo, las horizontales. */
const FRONT = 1.4;
const SIDE = 2;
const FLAT = 2;
const ATLAS_WIDTH = FRONT + SIDE;

/** Alturas, respecto a su cuerpo, que cubre la piedra de cada trampa. */
export const WALL_RANGE: [number, number] = [-3.05, 0.05];
/** Más arriba no se ve: la columna sale de la pantalla. */
export const COLUMN_RANGE: [number, number] = [-0.05, 7.5];

/** Reparte el lienzo por las caras según hacia dónde miran. */
export function applyTrapUvs(
  geometry: THREE.BufferGeometry,
  [bottom, top]: [number, number]
): void {
  const position = geometry.getAttribute('position');
  const normal = geometry.getAttribute('normal');
  const uv = geometry.getAttribute('uv');
  const height = top - bottom + FLAT;
  for (let i = 0; i < position.count; i++) {
    const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)];
    const isFront = Math.abs(normal.getZ(i)) > 0.7;
    const isSide = Math.abs(normal.getX(i)) >= Math.abs(normal.getY(i));
    const u = isFront || !isSide ? x + FRONT / 2 : FRONT + z + SIDE / 2;
    const v = isFront || isSide ? y - bottom + FLAT : z + FLAT / 2;
    uv.setXY(i, u / ATLAS_WIDTH, v / height);
  }
  uv.needsUpdate = true;
}

type Random = () => number;

/** Mancha irregular de musgo, hecha de matas pequeñas. */
function paintMoss(
  ctx: CanvasRenderingContext2D,
  random: Random,
  growth: Growth,
  x: number,
  y: number,
  spread: number
) {
  for (let i = 0; i < 46; i++) {
    const angle = random() * Math.PI * 2;
    const distance = random() ** 0.7 * spread;
    ctx.globalAlpha = 0.5 + random() * 0.45;
    ctx.fillStyle = pick(growth.moss, random);
    ctx.beginPath();
    ctx.ellipse(
      x + Math.cos(angle) * distance,
      y + Math.sin(angle) * distance * 0.55,
      3 + random() * 8,
      2 + random() * 5,
      random() * 3,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** Relieve tallado, como el de las columnas del fondo. */
function paintFrieze(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number
) {
  ctx.fillStyle = 'rgba(30, 24, 18, 0.45)';
  ctx.fillRect(x, y, width, height);
  const count = Math.round(width / height);
  const size = width / count;
  const strokeSpiral = (dx: number, dy: number, color: string) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = 6;
    for (let i = 0; i < count; i++) {
      const left = x + i * size + dx;
      const at = (kx: number, ky: number): [number, number] => [
        left + kx * size,
        y + ky * height + dy,
      ];
      ctx.beginPath();
      ctx.moveTo(...at(0.12, 0.88));
      ctx.lineTo(...at(0.12, 0.14));
      ctx.lineTo(...at(0.86, 0.14));
      ctx.lineTo(...at(0.86, 0.72));
      ctx.lineTo(...at(0.38, 0.72));
      ctx.lineTo(...at(0.38, 0.42));
      ctx.lineTo(...at(0.62, 0.42));
      ctx.stroke();
    }
  };
  strokeSpiral(2, 3, 'rgba(18, 13, 9, 0.85)');
  strokeSpiral(0, 0, '#aba08c');
  ctx.fillStyle = 'rgba(16, 12, 8, 0.8)';
  ctx.fillRect(x, y - 5, width, 5);
  ctx.fillRect(x, y + height, width, 5);
}

/** Piedra gastada de una trampa, con lo que ha crecido encima. */
export function createTrapStoneTexture(
  worldId: WorldId,
  [bottom, top]: [number, number],
  friezes: number[]
): THREE.CanvasTexture {
  const growth = GROWTH[worldId];
  const random = createRandom(Math.round(top * 100) + worldId.length);
  const width = ATLAS_WIDTH * PX;
  const bodyHeight = (top - bottom) * PX;
  const height = bodyHeight + FLAT * PX;

  return createTexture(width, height, (ctx) => {
    ctx.fillStyle = '#2a241d';
    ctx.fillRect(0, 0, width, height);

    // Sillares desiguales
    const course = 0.5 * PX;
    for (let y = 0, row = 0; y < height; y += course, row++) {
      let x = -random() * 80 - (row % 2) * 60;
      while (x < width) {
        const w = 100 + random() * 90;
        const shade = random() * 30 - 12;
        const [r, g, b] = [186 + shade, 176 + shade, 157 + shade];
        const gradient = ctx.createLinearGradient(0, y, 0, y + course);
        gradient.addColorStop(0, `rgb(${r + 14}, ${g + 13}, ${b + 11})`);
        gradient.addColorStop(1, `rgb(${r - 26}, ${g - 27}, ${b - 27})`);
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.roundRect(x + 3, y + 3, w - 6, course - 6, 5 + random() * 9);
        ctx.fill();
        if (random() > 0.45) {
          ctx.strokeStyle = 'rgba(24, 18, 12, 0.7)';
          ctx.lineWidth = 1.5 + random() * 2;
          ctx.beginPath();
          let cx = x + 10 + random() * (w - 20);
          let cy = y + 3;
          ctx.moveTo(cx, cy);
          while (cy < y + course * (0.4 + random() * 0.6)) {
            cx += random() * 26 - 13;
            cy += 10 + random() * 14;
            ctx.lineTo(cx, cy);
          }
          ctx.stroke();
        }
        x += w;
      }
    }

    // Poros y desconchones
    for (let i = 0; i < (width * height) / 420; i++) {
      ctx.fillStyle =
        random() > 0.4 ? 'rgba(28, 22, 15, 0.26)' : 'rgba(226, 214, 190, 0.16)';
      const size = 1 + random() * 4;
      ctx.fillRect(random() * width, random() * height, size * 1.6, size);
    }

    for (const at of friezes) {
      paintFrieze(ctx, 0, (top - at) * PX, FRONT * PX, 0.34 * PX);
      paintFrieze(ctx, FRONT * PX, (top - at) * PX, SIDE * PX, 0.34 * PX);
    }

    // Chorretones
    for (let i = 0; i < 26; i++) {
      const x = random() * width;
      const y = random() * bodyHeight * 0.8;
      const length = 60 + random() * 190;
      const w = 8 + random() * 26;
      const gradient = ctx.createLinearGradient(0, y, 0, y + length);
      gradient.addColorStop(
        0,
        `rgba(${growth.stain}, ${0.3 + random() * 0.2})`
      );
      gradient.addColorStop(1, `rgba(${growth.stain}, 0)`);
      ctx.fillStyle = gradient;
      ctx.fillRect(x, y, w, length);
    }

    // Cantos oscurecidos: dan volumen a cada cara
    for (const [x, w] of [
      [0.08 * PX, 1.24 * PX],
      [FRONT * PX + 0.12 * PX, 1.76 * PX],
    ] as const) {
      const gradient = ctx.createLinearGradient(x, 0, x + w, 0);
      gradient.addColorStop(0, 'rgba(20, 14, 9, 0.5)');
      gradient.addColorStop(0.16, 'rgba(20, 14, 9, 0)');
      gradient.addColorStop(0.84, 'rgba(20, 14, 9, 0)');
      gradient.addColorStop(1, 'rgba(20, 14, 9, 0.5)');
      ctx.fillStyle = gradient;
      ctx.fillRect(x - 0.1 * PX, 0, w + 0.2 * PX, bodyHeight);
    }

    // Musgo en juntas, repisas y caras horizontales
    for (let i = 0; i < bodyHeight / 34; i++) {
      const row = Math.floor(random() * (bodyHeight / course));
      paintMoss(ctx, random, growth, random() * width, row * course, 34);
    }
    for (let i = 0; i < 16; i++) {
      const y = bodyHeight + random() * FLAT * PX;
      paintMoss(ctx, random, growth, random() * FRONT * PX, y, 46);
    }

    if (growth.ember) {
      ctx.strokeStyle = growth.ember;
      ctx.lineWidth = 2.5;
      for (let i = 0; i < 9; i++) {
        let x = random() * width;
        let y = random() * bodyHeight;
        ctx.globalAlpha = 0.45 + random() * 0.3;
        ctx.beginPath();
        ctx.moveTo(x, y);
        for (let k = 0; k < 4; k++) {
          x += random() * 30 - 15;
          y += 8 + random() * 14;
          ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
  });
}

/** Lianas que cuelgan sobre una cara; el resto del plano es transparente. */
export function createVinesTexture(
  worldId: WorldId,
  height: number,
  strands: number
): THREE.CanvasTexture {
  const growth = GROWTH[worldId];
  const random = createRandom(Math.round(height * 100) + worldId.length * 7);
  const width = 1.5 * PX;
  const total = height * PX;

  return createTexture(width, total, (ctx) => {
    ctx.lineCap = 'round';
    for (let i = 0; i < strands; i++) {
      // Más por los lados que por el centro, para dejar ver la piedra
      const side = i % 2 === 0 ? 0.06 : 0.94;
      let x = (side + (random() - 0.5) * (i < 4 ? 0.1 : 0.62)) * width;
      let y = random() * total * (i < 4 ? 0.08 : 0.55);
      const end = Math.min(total - 12, y + total * (0.3 + random() * 0.65));
      const sway = random() * 6;
      while (y < end) {
        const nextX = x + Math.sin(y * 0.03 + sway) * 4 + random() * 4 - 2;
        const nextY = y + 12;
        ctx.strokeStyle = growth.stem;
        ctx.lineWidth = 4.5 - 2.5 * (y / total);
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(nextX, nextY);
        ctx.stroke();
        for (const direction of [-1, 1]) {
          if (random() > growth.leafiness) continue;
          ctx.fillStyle = pick(growth.leaf, random);
          ctx.beginPath();
          ctx.ellipse(
            nextX + direction * 8,
            nextY + 2,
            6 + random() * 5,
            3 + random() * 3,
            direction * (0.5 + random() * 0.6),
            0,
            Math.PI * 2
          );
          ctx.fill();
        }
        x = nextX;
        y = nextY;
      }
    }
  });
}
