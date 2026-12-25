import type { HelpGesture, HelpPoint } from '../../core/help';

const CHALK = '#fef3c7';
const INK = '#1c0d04';
const POINT_RADIUS = 8;
const HEAD = 10;
/** Lo que dibuja una vuelta de rueda, en px. */
const WHEEL_REACH = 34;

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

/** Trazo claro con borde oscuro: se lee sobre las losas y sobre el fondo. */
function strokeChalk(ctx: CanvasRenderingContext2D, path: Path2D, width = 2.5) {
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = INK;
  ctx.lineWidth = width + 3;
  ctx.stroke(path);
  ctx.strokeStyle = CHALK;
  ctx.lineWidth = width;
  ctx.stroke(path);
}

function circle(x: number, y: number, radius: number): Path2D {
  const path = new Path2D();
  path.arc(x, y, radius, 0, 2 * Math.PI);
  return path;
}

function line(from: HelpPoint, to: HelpPoint): Path2D {
  const path = new Path2D();
  path.moveTo(from.x, from.y);
  path.lineTo(to.x, to.y);
  return path;
}

/** Un dedo: hueco si no toca, relleno al tocar. */
function drawPoint(
  ctx: CanvasRenderingContext2D,
  { x, y }: HelpPoint,
  isDown: boolean
) {
  const dot = circle(x, y, POINT_RADIUS);
  strokeChalk(ctx, dot);
  if (!isDown) return;
  ctx.fillStyle = CHALK;
  ctx.fill(dot);
}

function drawLabel(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number
) {
  ctx.font = 'italic 700 20px "STIX Two Text", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5;
  ctx.strokeText(text, x, y);
  ctx.fillStyle = CHALK;
  ctx.fillText(text, x, y);
}

/** Vector a puntos del origen al dedo, con su etiqueta en el lado libre. */
function drawVector(
  ctx: CanvasRenderingContext2D,
  from: HelpPoint,
  to: HelpPoint,
  gap: number,
  label: string | undefined,
  side: number,
  /** En qué parte del vector va la etiqueta, de 0 a 1. */
  labelAt = 0.5
) {
  const [dx, dy] = [to.x - from.x, to.y - from.y];
  const length = Math.hypot(dx, dy);
  // Más corto no cabría la punta
  const reach = length - gap;
  if (reach < HEAD) return;
  const opacity = ctx.globalAlpha;
  ctx.save();
  ctx.globalAlpha = opacity * Math.min(1, (reach - HEAD) / 8);
  ctx.save();
  ctx.translate(from.x, from.y);
  ctx.rotate(Math.atan2(dy, dx));
  const shaft = line({ x: 0, y: 0 }, { x: reach - 2, y: 0 });
  ctx.lineCap = 'butt';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5.5;
  ctx.stroke(shaft);
  ctx.setLineDash([5, 4]);
  ctx.strokeStyle = CHALK;
  ctx.lineWidth = 2.5;
  ctx.stroke(shaft);
  ctx.setLineDash([]);
  const head = new Path2D();
  head.moveTo(reach - HEAD, -HEAD * 0.6);
  head.lineTo(reach, 0);
  head.lineTo(reach - HEAD, HEAD * 0.6);
  strokeChalk(ctx, head);
  ctx.restore();

  if (label) {
    const isVertical = Math.abs(dy) > Math.abs(dx);
    const x = from.x + dx * labelAt + (isVertical ? side * 24 : 0);
    const y = from.y + dy * labelAt + (isVertical ? 0 : side * 24);
    drawLabel(ctx, label, x, y);
  }
  ctx.restore();
}

/** `wheel`: en escritorio el ratón no se mueve, gira la rueda. */
export type HelpInput = 'point' | 'wheel' | 'none';

/** El gesto de un instante, como puntos y vectores, por encima de la escena. */
export function drawGesture(
  ctx: CanvasRenderingContext2D,
  toScreen: ToScreen,
  {
    points,
    from,
    anchor,
    label,
    side,
    turn,
    ripples,
    isDown,
    opacity,
  }: HelpGesture,
  input: HelpInput
) {
  if (input === 'none' || opacity <= 0) return;
  const place = (point: HelpPoint): HelpPoint => {
    const [x, y] = toScreen(point.x, point.y);
    return { x, y };
  };
  const [first, second] = points.map(place) as [HelpPoint, HelpPoint?];
  const middle = second
    ? { x: (first.x + second.x) / 2, y: (first.y + second.y) / 2 }
    : first;

  ctx.save();
  ctx.globalAlpha = opacity;
  if (input === 'wheel') {
    const at = from ? place(from) : middle;
    const to = { x: at.x, y: at.y - turn * WHEEL_REACH };
    drawVector(ctx, at, to, 0, undefined, side);
    drawPoint(ctx, at, isDown);
    ctx.restore();
    return;
  }

  if (anchor) strokeChalk(ctx, line(place(anchor), first), 2);
  if (second) strokeChalk(ctx, line(first, second), 2);
  if (from) {
    // Con dos dedos la punta llega al segmento; con uno, al borde del punto
    const gap = second ? 3 : POINT_RADIUS + 3;
    const start = place(from);
    // Con dos dedos, junto al origen: más allá pisaría uno de los puntos
    drawVector(ctx, start, middle, gap, label, side, second ? 0.1 : 0.5);
  } else if (second && label) {
    // A la izquierda del centro la curva pasa por debajo del segmento
    drawLabel(ctx, label, first.x + (second.x - first.x) * 0.3, first.y - 16);
  }
  for (const progress of ripples) {
    ctx.save();
    ctx.globalAlpha = opacity * (1 - progress);
    strokeChalk(ctx, circle(first.x, first.y, POINT_RADIUS + progress * 30), 2);
    ctx.restore();
  }
  drawPoint(ctx, first, isDown);
  if (second) drawPoint(ctx, second, isDown);
  ctx.restore();
}
