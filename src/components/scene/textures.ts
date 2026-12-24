import * as THREE from 'three';

export function createStoneBridgeTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.fillStyle = '#24170d';
    ctx.fillRect(0, 0, 512, 256);

    const rows = 4;
    const cols = 6;
    const tileW = 512 / cols;
    const tileH = 256 / rows;

    for (let r = 0; r < rows; r++) {
      const offsetX = (r % 2) * (tileW * 0.48);
      for (let c = -1; c <= cols; c++) {
        const x = c * tileW + offsetX;
        const y = r * tileH;
        const hash = Math.abs(Math.sin(r * 13.7 + c * 29.3));
        const shade = Math.round((hash - 0.5) * 44);
        const red = Math.min(255, Math.max(40, 152 + shade));
        const green = Math.min(255, Math.max(35, 126 + shade));
        const blue = Math.min(255, Math.max(25, 88 + shade));

        ctx.fillStyle = `rgb(${red}, ${green}, ${blue})`;
        ctx.fillRect(x + 4, y + 4, tileW - 8, tileH - 8);

        // Chipped dark cracks across weathered flagstones
        if (hash > 0.35) {
          ctx.strokeStyle = 'rgba(20, 11, 5, 0.72)';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(x + 12, y + 8 + hash * 16);
          ctx.lineTo(x + tileW * 0.5, y + tileH * 0.52);
          ctx.lineTo(x + tileW - 14, y + tileH - 10 - hash * 14);
          ctx.stroke();
        }

        // Moss & soot weathering
        if (hash < 0.32) {
          ctx.fillStyle = 'rgba(54, 78, 36, 0.42)';
          ctx.fillRect(x + 4, y + 4, tileW * 0.45, tileH * 0.35);
        }
      }
    }

    // Worn broken bronze edge trim
    ctx.fillStyle = '#8a6024';
    ctx.fillRect(0, 0, 512, 10);
    ctx.fillRect(0, 246, 512, 10);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/** Sillares grandes de piedra pálida: solo para trampas, nunca en el puente. */
export function createTrapStoneTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.fillStyle = '#4a4d55';
    ctx.fillRect(0, 0, 512, 512);
    const rows = 4;
    const tileH = 512 / rows;
    for (let r = 0; r < rows; r++) {
      const offset = (r % 2) * 128;
      for (let c = -1; c < 2; c++) {
        const x = c * 256 + offset;
        const y = r * tileH;
        // El mismo sillar a los dos lados del corte: la textura se repite
        const hash = Math.abs(Math.sin(r * 12.9 + ((c + 2) % 2) * 41.3));
        const shade = Math.round(hash * 34);
        ctx.fillStyle = `rgb(${158 + shade}, ${163 + shade}, ${170 + shade})`;
        ctx.fillRect(x + 5, y + 5, 246, tileH - 10);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
        ctx.fillRect(x + 5, y + 5, 246, 6);
        ctx.fillStyle = 'rgba(52, 58, 72, 0.28)';
        ctx.fillRect(x + 5, y + tileH - 15, 246, 10);
        // Picado de la piedra
        for (let i = 0; i < 26; i++) {
          const px = Math.abs(Math.sin(i * 7.1 + hash * 90)) * 225;
          const py = Math.abs(Math.sin(i * 3.3 + hash * 50)) * (tileH - 32);
          ctx.fillStyle =
            i % 3 === 0 ? 'rgba(235, 240, 248, 0.22)' : 'rgba(48, 54, 68, 0.2)';
          ctx.fillRect(
            x + 10 + px,
            y + 12 + py,
            5 + (i % 4) * 4,
            4 + (i % 3) * 2
          );
        }
        ctx.strokeStyle = 'rgba(60, 64, 76, 0.6)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(x + 40 + hash * 120, y + 5);
        ctx.lineTo(x + 60 + hash * 110, y + tileH * 0.4);
        ctx.lineTo(x + 40 + hash * 150, y + tileH * 0.62);
        ctx.stroke();
      }
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export function createAncientTempleStoneTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.fillStyle = '#1d120a';
    ctx.fillRect(0, 0, 512, 512);

    const rows = 5;
    const cols = 4;
    const tileW = 512 / cols;
    const tileH = 512 / rows;

    for (let r = 0; r < rows; r++) {
      const offset = (r % 2) * (tileW * 0.45);
      for (let c = -1; c <= cols; c++) {
        const x = c * tileW + offset;
        const y = r * tileH;
        const hash = Math.abs(Math.sin(r * 19.3 + c * 37.7));
        const base = Math.round(92 + hash * 46);
        ctx.fillStyle = `rgb(${base + 22}, ${base + 8}, ${base - 14})`;
        ctx.fillRect(x + 5, y + 5, tileW - 10, tileH - 10);

        // Deep jagged ruin cracks
        ctx.strokeStyle = 'rgba(18, 10, 4, 0.78)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(x + 16, y + 10);
        ctx.lineTo(x + tileW * 0.45, y + tileH * 0.55);
        ctx.lineTo(x + tileW * 0.78, y + tileH - 12);
        ctx.stroke();

        // Chipped dark corners
        ctx.fillStyle = 'rgba(20, 11, 5, 0.55)';
        ctx.fillRect(x + 5, y + 5, 14 * hash, 12 * hash);
      }
    }

    // Moss & grime patches
    const mossGrad = ctx.createLinearGradient(0, 0, 0, 110);
    mossGrad.addColorStop(0, 'rgba(54, 82, 38, 0.65)');
    mossGrad.addColorStop(1, 'rgba(54, 82, 38, 0)');
    ctx.fillStyle = mossGrad;
    ctx.fillRect(0, 0, 512, 110);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function paintRust(ctx: CanvasRenderingContext2D, size: number): void {
  ctx.fillStyle = '#b4b6ba';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 260; i++) {
    const x = (i * 97 + ((i * i) % 53)) % size;
    const y = (i * 61 + ((i * i) % 71)) % size;
    const r = 6 + (i % 7) * 5;
    const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
    const tone = ['122, 62, 26', '58, 42, 30', '168, 156, 136'][i % 3];
    grad.addColorStop(0, `rgba(${tone}, 0.42)`);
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

    // Banda de acero claro: el bronce queda para la reliquia
    ring(150, 58, '#c3c7cf');
    ring(180, 5, '#23262e');
    ring(120, 5, '#23262e');
    ctx.strokeStyle = '#8f1d14';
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
    ctx.fillStyle = '#a39a8c';
    ctx.fillRect(0, 0, 128, 512);
    for (let i = 0; i < 90; i++) {
      const x = (i * 37) % 128;
      const y = (i * 149) % 512;
      ctx.fillStyle =
        i % 3 === 0 ? 'rgba(226, 218, 204, 0.3)' : 'rgba(52, 46, 42, 0.26)';
      ctx.fillRect(x, y, 2 + (i % 3), 90 + (i % 5) * 40);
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
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    // Aged hammered bronze base
    const grad = ctx.createLinearGradient(0, 0, 0, 128);
    grad.addColorStop(0, '#7c5321');
    grad.addColorStop(0.5, '#c89238');
    grad.addColorStop(1, '#684319');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 128);

    // Subtle hammered metal patina noise
    for (let i = 0; i < 240; i++) {
      const x = (i * 47) % 512;
      const y = (i * 29) % 128;
      ctx.fillStyle =
        i % 2 === 0 ? 'rgba(30, 16, 6, 0.16)' : 'rgba(255, 232, 165, 0.14)';
      ctx.fillRect(x, y, 7, 5);
    }

    // Chiseled dark borders
    ctx.fillStyle = '#3b230d';
    ctx.fillRect(0, 8, 512, 6);
    ctx.fillRect(0, 114, 512, 6);

    // Engraved ancient mathematical runes along the ring
    ctx.strokeStyle = '#3b230d';
    ctx.lineWidth = 3;
    for (let x = 20; x < 512; x += 64) {
      // Diamond & circle relic motif
      ctx.beginPath();
      ctx.moveTo(x + 16, 36);
      ctx.lineTo(x + 32, 64);
      ctx.lineTo(x + 16, 92);
      ctx.lineTo(x, 64);
      ctx.closePath();
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(x + 48, 64, 12, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export function createEulerRelicTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.clearRect(0, 0, 512, 512);

    // Subtle warm amber aura behind the equation
    const aura = ctx.createRadialGradient(256, 256, 18, 256, 256, 210);
    aura.addColorStop(0, 'rgba(251, 191, 36, 0.42)');
    aura.addColorStop(0.55, 'rgba(217, 119, 6, 0.14)');
    aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = aura;
    ctx.fillRect(0, 0, 512, 512);

    // Glowing golden e^(iπ)
    ctx.shadowColor = '#f59e0b';
    ctx.shadowBlur = 24;
    ctx.fillStyle = '#fef08a';
    ctx.textBaseline = 'alphabetic';

    // Base "e"
    ctx.font = 'italic bold 220px Georgia, "Times New Roman", serif';
    ctx.fillText('e', 112, 336);

    // Exponent "iπ"
    ctx.font = 'italic bold 132px Georgia, "Times New Roman", serif';
    ctx.fillText('iπ', 246, 224);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export function createGoalEmblemTexture(
  symbol: string,
  glowColor = '#f59e0b'
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.clearRect(0, 0, 512, 256);

    // Warm relic aura
    const aura = ctx.createRadialGradient(256, 128, 16, 256, 128, 220);
    aura.addColorStop(0, `${glowColor}66`);
    aura.addColorStop(0.55, `${glowColor}1f`);
    aura.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = aura;
    ctx.fillRect(0, 0, 512, 256);

    // Subtle carved relic frame lines
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.55)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(86, 46);
    ctx.lineTo(426, 46);
    ctx.moveTo(86, 210);
    ctx.lineTo(426, 210);
    ctx.stroke();

    // Glowing golden mathematical formula
    ctx.shadowColor = glowColor;
    ctx.shadowBlur = 22;
    ctx.fillStyle = '#fef08a';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const fontSize = symbol.length > 7 ? 74 : 96;
    ctx.font = `italic bold ${fontSize}px Georgia, "Times New Roman", serif`;
    ctx.fillText(symbol, 256, 130);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export function createOrbMistTexture(tint = '#fbbf24'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.clearRect(0, 0, 256, 256);

    for (let i = 0; i < 18; i++) {
      const cx = (i * 59 + 31) % 256;
      const cy = (i * 83 + 17) % 256;
      const r = 34 + (i % 4) * 18;
      const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, r);
      grad.addColorStop(0, `${tint}55`);
      grad.addColorStop(0.5, `${tint}20`);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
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

/** Runas encendidas de las zonas de impulso. */
export function createRuneTexture(): THREE.CanvasTexture {
  return createTileTexture((ctx) => {
    ctx.fillStyle = '#06262e';
    ctx.fillRect(0, 0, 256, 256);
    // Más luz hacia un lado: al moverse se nota hacia dónde corre
    const glow = ctx.createLinearGradient(0, 0, 256, 0);
    glow.addColorStop(0, 'rgba(34, 211, 238, 0)');
    glow.addColorStop(0.85, 'rgba(34, 211, 238, 0.75)');
    glow.addColorStop(1, 'rgba(34, 211, 238, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 256, 256);

    ctx.strokeStyle = '#cffafe';
    ctx.shadowColor = '#22d3ee';
    ctx.shadowBlur = 14;
    ctx.lineWidth = 13;
    ctx.lineCap = 'round';
    const runes: [number, number][][] = [
      [
        [0, 1],
        [0, 0],
        [0.6, 0.35],
        [0, 0.6],
      ],
      [
        [0.3, 1],
        [0.3, 0],
        [0.7, 0.3],
        [0.3, 0.5],
        [0, 0.3],
      ],
      [
        [0, 0],
        [0.6, 0.5],
        [0, 1],
        [0.6, 1],
      ],
    ];
    runes.forEach((rune, i) => {
      ctx.beginPath();
      rune.forEach(([x, y], k) => {
        const px = 26 + i * 85 + x * 58;
        const py = (i % 2 === 0 ? 40 : 86) + y * 130;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();
    });
  });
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
