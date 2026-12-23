import * as THREE from 'three';

export function createStoneBridgeTexture(
  withBronzeTrim = true
): THREE.CanvasTexture {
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
    if (withBronzeTrim) {
      ctx.fillStyle = '#8a6024';
      ctx.fillRect(0, 0, 512, 10);
      ctx.fillRect(0, 246, 512, 10);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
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

export function createCarvedFloorTexture(
  accentHex = '#d99b26'
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.fillStyle = '#3a2718';
    ctx.fillRect(0, 0, 512, 512);

    // 4x4 carved stone floor flagstones
    const step = 128;
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        const shade = ((r * 7 + c * 11) % 5) * 6;
        ctx.fillStyle = `rgb(${136 + shade}, ${110 + shade}, ${76 + shade})`;
        ctx.fillRect(c * step + 5, r * step + 5, step - 10, step - 10);
      }
    }

    // Engraved temple border inlay
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 10;
    ctx.strokeRect(24, 24, 464, 464);

    ctx.strokeStyle = 'rgba(30, 18, 8, 0.65)';
    ctx.lineWidth = 4;
    ctx.strokeRect(36, 36, 440, 440);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function paintRust(ctx: CanvasRenderingContext2D, size: number): void {
  ctx.fillStyle = '#7d7468';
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

    // Engraved bronze band with the same diamonds as the Möbius relic
    ring(150, 58, '#a87530');
    ring(180, 5, '#3b230d');
    ring(120, 5, '#3b230d');
    ctx.strokeStyle = '#3b230d';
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
    ctx.fillStyle = '#6b4626';
    ctx.fillRect(0, 0, 128, 512);
    for (let i = 0; i < 90; i++) {
      const x = (i * 37) % 128;
      const y = (i * 149) % 512;
      ctx.fillStyle =
        i % 3 === 0 ? 'rgba(172, 122, 70, 0.3)' : 'rgba(28, 15, 6, 0.38)';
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

export function createFlagTexture(
  label: string,
  bgColor: string,
  textColor = '#fef3c7'
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, 256, 128);

    // Ancient gold embroidered double border
    ctx.strokeStyle = '#eab308';
    ctx.lineWidth = 8;
    ctx.strokeRect(6, 6, 244, 116);

    ctx.strokeStyle = 'rgba(20, 10, 4, 0.55)';
    ctx.lineWidth = 3;
    ctx.strokeRect(14, 14, 228, 100);

    ctx.fillStyle = textColor;
    ctx.font = 'bold 50px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 128, 66);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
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

export function createWornLeatherTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.fillStyle = '#5a3319';
    ctx.fillRect(0, 0, 256, 256);

    for (let i = 0; i < 320; i++) {
      const x = (i * 37) % 256;
      const y = (i * 53) % 256;
      ctx.fillStyle =
        i % 3 === 0 ? 'rgba(25, 12, 4, 0.22)' : 'rgba(150, 96, 52, 0.16)';
      ctx.fillRect(x, y, 12, 3);
    }

    // Subtle stitched border
    ctx.strokeStyle = '#2b160a';
    ctx.setLineDash([8, 6]);
    ctx.lineWidth = 3;
    ctx.strokeRect(10, 10, 236, 236);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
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
