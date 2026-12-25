import type { HelpPointer } from '../../core/help';

const SELECTED = '#fde047';

type ToScreen = (x: number, y: number) => [number, number];

/** Deja el lienzo limpio, a su tamaño y listo para dibujar en px de pantalla. */
export function prepareCanvas(
  canvas: HTMLCanvasElement,
  width: number,
  height: number
): CanvasRenderingContext2D | null {
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const ratio = Math.min(2, window.devicePixelRatio);
  const [w, h] = [Math.round(width * ratio), Math.round(height * ratio)];
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.clearRect(0, 0, width, height);
  return ctx;
}

/** Mano a línea, con la punta de los dedos en el origen. */
function createHand(fingers: 1 | 2): Path2D {
  const hand = new Path2D();
  const left = fingers === 2 ? -11.5 : -5.5;
  hand.roundRect(left, -6, 11, 40, 5.5);
  if (fingers === 2) hand.roundRect(0.5, -6, 11, 40, 5.5);
  hand.roundRect(left, 18, 35, 28, 10);
  const thumb = new Path2D();
  thumb.roundRect(-5.5, -11, 11, 22, 5.5);
  hand.addPath(thumb, new DOMMatrix().translate(left - 2.5, 27).rotate(-28));
  return hand;
}

const CURSOR = 'M0 0V22L6 17L10 26L14 24L10 15.5H18Z';

function drawPointer(
  ctx: CanvasRenderingContext2D,
  toScreen: ToScreen,
  { x, y, fingers, isDown, opacity }: HelpPointer,
  isTouch: boolean
) {
  if (opacity <= 0) return;
  ctx.save();
  ctx.translate(...toScreen(x, y));
  ctx.lineJoin = 'round';
  if (isDown) {
    ctx.globalAlpha = opacity * 0.8;
    ctx.strokeStyle = SELECTED;
    ctx.lineWidth = 2;
    for (const dx of fingers === 2 && isTouch ? [-6, 6] : [0]) {
      ctx.beginPath();
      ctx.arc(dx, 0, 13, 0, 2 * Math.PI);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = opacity;
  const shape = isTouch ? createHand(fingers) : new Path2D(CURSOR);
  // Contorno y relleno aparte: así los dedos se funden en una sola silueta
  ctx.strokeStyle = '#fef3c7';
  ctx.lineWidth = 3.5;
  ctx.stroke(shape);
  ctx.fillStyle = '#3d2514';
  ctx.fill(shape);
  ctx.restore();
}

/** Ratón con la rueda girando, para los gestos que en escritorio son de rueda. */
function drawWheel(
  ctx: CanvasRenderingContext2D,
  toScreen: ToScreen,
  { y, opacity }: HelpPointer,
  turn: number
) {
  ctx.save();
  ctx.globalAlpha = opacity;
  ctx.translate(...toScreen(0, y));
  ctx.fillStyle = '#3d2514';
  ctx.strokeStyle = '#fef3c7';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-13, 0, 26, 40, 13);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = SELECTED;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 10 - turn * 5);
  ctx.lineTo(0, 15 - turn * 5);
  ctx.stroke();
  ctx.restore();
}

export type HelpInput = 'touch' | 'mouse' | 'wheel' | 'none';

/** Dedos, cursor o rueda de un instante, por encima de la escena. */
export function drawPointers(
  ctx: CanvasRenderingContext2D,
  toScreen: ToScreen,
  pointers: HelpPointer[],
  input: HelpInput
) {
  if (input === 'none') return;
  if (input === 'wheel') {
    const [pointer] = pointers;
    const turn = Math.sin(performance.now() / 160);
    if (pointer) drawWheel(ctx, toScreen, { ...pointer, y: 0.35 }, turn);
    return;
  }
  for (const pointer of pointers) {
    drawPointer(ctx, toScreen, pointer, input === 'touch');
  }
}
