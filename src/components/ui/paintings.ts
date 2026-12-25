/**
 * Dibujos de las piezas del juego en un lienzo, sin Three.js: la escena los usa
 * de textura y la ayuda los pinta tal cual.
 */

/** Losas del puente. */
export function paintStoneBridge(): HTMLCanvasElement {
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

  return canvas;
}

/** Piedra vieja de las peanas. */
export function paintTempleStone(): HTMLCanvasElement {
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

  return canvas;
}

/** Tira de bronce grabado del aro de Möbius. */
export function paintEngravedBronze(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    // Aged hammered bronze base
    const grad = ctx.createLinearGradient(0, 0, 0, 128);
    grad.addColorStop(0, '#7a4f20');
    grad.addColorStop(0.5, '#bd8636');
    grad.addColorStop(1, '#6a4319');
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

  return canvas;
}

/** El e^(iπ) que brilla dentro de Möbius. */
export function paintEulerRelic(): HTMLCanvasElement {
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

  return canvas;
}

/** Fórmula que flota dentro de la meta. */
export function paintGoalEmblem(
  symbol: string,
  glowColor = '#f59e0b'
): HTMLCanvasElement {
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

  return canvas;
}

/** Bruma de la esfera de la meta y del plato. */
export function paintOrbMist(tint = '#fbbf24'): HTMLCanvasElement {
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

  return canvas;
}

/** Resplandor redondo, en blanco. */
export function paintHalo(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const gradient = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
    gradient.addColorStop(0, 'rgba(255, 255, 255, 0.75)');
    gradient.addColorStop(0.35, 'rgba(255, 255, 255, 0.36)');
    gradient.addColorStop(0.7, 'rgba(255, 255, 255, 0.08)');
    gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 256, 256);
  }
  return canvas;
}
