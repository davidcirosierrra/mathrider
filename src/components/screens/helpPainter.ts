import {
  HELP_LEVEL,
  type HelpFrame,
  type HelpPage,
  type HelpPointer,
} from '../../core/help';
import {
  getGoalX,
  getLaunchX,
  getRingBase,
  getWeightAnchor,
} from '../../core/launchPad';
import { WORLDS } from '../../core/levels';
import {
  gravityToWeightDrop,
  launchArrows,
  MAX_ARROWS,
  MAX_RESTITUTION,
  restitutionToBounce,
} from '../../core/physicsControls';
import { evaluateSegments, type SegmentDef } from '../../core/piecewise';
import { sampleTerrainCurve } from '../../core/terrainGeometry';
import {
  paintEngravedBronze,
  paintEulerRelic,
  paintGoalEmblem,
  paintHalo,
  paintOrbMist,
  paintStoneBridge,
  paintTempleStone,
} from '../ui/paintings';

/** Lo que se ve del suelo, en unidades: la cámara mira un poco desde arriba. */
const TOP_VIEW = 0.44;
const THICKNESS = 0.24;
/** Las mismas baldosas por unidad que en la escena. */
const TILES_PER_UNIT = 0.45;
const SAMPLES = 72;
const MOBIUS_PX = 192;
const SELECTED = '#fde047';
const CYAN = '#67e8f9';
const INK = '#1c0d04';
const GOAL_RADIUS = 0.82;

/** Mundo que tiene que caber en cada pantalla. */
const BOUNDS: Record<
  HelpPage['id'],
  { x: number; bottom: number; top: number }
> = {
  launch: { x: 7.6, bottom: 0.1, top: 4.8 },
  segment: { x: 5.6, bottom: -0.9, top: 4.4 },
};
const MAX_SCALE = 84;

export interface HelpView {
  width: number;
  height: number;
  scale: number;
  toX: (x: number) => number;
  toY: (y: number) => number;
}

export function createHelpView(
  page: HelpPage['id'],
  width: number,
  height: number,
  insets: { top: number; bottom: number }
): HelpView {
  const { x, bottom, top } = BOUNDS[page];
  const free = height - insets.top - insets.bottom;
  const scale = Math.min(width / (2 * x), free / (top - bottom), MAX_SCALE);
  const middle = insets.top + free / 2;
  return {
    width,
    height,
    scale,
    toX: (wx) => width / 2 + wx * scale,
    toY: (wy) => middle - (wy - (top + bottom) / 2) * scale,
  };
}

/** Texturas de la escena, listas para pintar en plano. */
export interface HelpArt {
  /** Dos veces seguidas, para no tener que partir una losa al dar la vuelta. */
  bridge: HTMLCanvasElement;
  stone: HTMLCanvasElement;
  mobius: HTMLCanvasElement;
  euler: HTMLCanvasElement;
  mist: HTMLCanvasElement;
  halo: HTMLCanvasElement;
  emblem: HTMLCanvasElement;
}

function createCanvas(width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return { canvas, ctx: canvas.getContext('2d') };
}

/** El aro de bronce de Möbius: la tira grabada, enrollada. */
function paintMobiusRing(): HTMLCanvasElement {
  const { canvas, ctx } = createCanvas(MOBIUS_PX, MOBIUS_PX);
  if (!ctx) return canvas;
  const strip = paintEngravedBronze();
  const outer = MOBIUS_PX / 2 - 3;
  const inner = outer * 0.5;
  const slices = 96;
  ctx.translate(MOBIUS_PX / 2, MOBIUS_PX / 2);
  for (let i = 0; i < slices; i++) {
    const width = (2 * Math.PI * outer) / slices + 1;
    ctx.save();
    ctx.rotate((i / slices) * 2 * Math.PI);
    ctx.drawImage(
      strip,
      (i * strip.width) / slices,
      0,
      strip.width / slices,
      strip.height,
      -width / 2,
      -outer,
      width,
      outer - inner
    );
    ctx.restore();
  }
  // Remaches
  ctx.fillStyle = '#6b4522';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  for (let i = 0; i < 4; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 2);
    ctx.beginPath();
    ctx.rect(-8, -outer + 6, 16, outer - inner - 12);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  // Volumen de toro: oscuro en los bordes
  const shade = ctx.createRadialGradient(0, 0, inner, 0, 0, outer);
  shade.addColorStop(0, 'rgba(20, 10, 4, 0.75)');
  shade.addColorStop(0.4, 'rgba(255, 226, 160, 0.22)');
  shade.addColorStop(0.65, 'rgba(255, 226, 160, 0.08)');
  shade.addColorStop(1, 'rgba(20, 10, 4, 0.8)');
  ctx.beginPath();
  ctx.arc(0, 0, outer, 0, 2 * Math.PI);
  ctx.arc(0, 0, inner, 0, 2 * Math.PI, true);
  ctx.fillStyle = shade;
  ctx.fill();
  return canvas;
}

export function createHelpArt(): HelpArt {
  const tile = paintStoneBridge();
  const bridge = createCanvas(tile.width * 2, tile.height);
  bridge.ctx?.drawImage(tile, 0, 0);
  bridge.ctx?.drawImage(tile, tile.width, 0);
  return {
    bridge: bridge.canvas,
    stone: paintTempleStone(),
    mobius: paintMobiusRing(),
    euler: paintEulerRelic(),
    mist: paintOrbMist(),
    halo: paintHalo(),
    emblem: paintGoalEmblem(HELP_LEVEL.goalSymbol),
  };
}

function drawCentred(
  ctx: CanvasRenderingContext2D,
  image: HTMLCanvasElement,
  x: number,
  y: number,
  width: number,
  height = width
) {
  ctx.drawImage(image, x - width / 2, y - height / 2, width, height);
}

function drawBridge(
  ctx: CanvasRenderingContext2D,
  view: HelpView,
  art: HelpArt,
  segment: SegmentDef,
  isSelected: boolean
) {
  const { toX, toY, scale } = view;
  const { evaluate } = evaluateSegments([segment])[0]!;
  const points = sampleTerrainCurve((x) => evaluate(x) ?? NaN, {
    xMin: segment.xStart,
    xMax: segment.xEnd,
    segments: SAMPLES,
  }).map(({ x, y }) => ({ x: toX(x), y: toY(y) }));
  const half = (TOP_VIEW / 2) * scale;
  const thickness = THICKNESS * scale;
  const tile = art.bridge.width / 2;

  let along = 0;
  for (let i = 0; i < points.length - 1; i++) {
    const from = points[i]!;
    const to = points[i + 1]!;
    const length = Math.hypot(to.x - from.x, to.y - from.y) / scale;
    const sx = (along * TILES_PER_UNIT * tile) % tile;
    const sw = length * TILES_PER_UNIT * tile;
    along += length;
    // Un píxel de más hacia delante para que no se vean las juntas
    const extra = sw / Math.max(1, to.x - from.x);
    const drawSlice = (top: number, sy: number, sh: number, dh: number) => {
      ctx.save();
      ctx.transform(
        (to.x - from.x) / sw,
        (to.y - from.y) / sw,
        0,
        dh / sh,
        from.x,
        from.y + top
      );
      ctx.drawImage(art.bridge, sx, sy, sw + extra, sh, 0, 0, sw + extra, sh);
      ctx.restore();
    };
    drawSlice(half, 128, 64, thickness);
    drawSlice(-half, 0, art.bridge.height, 2 * half);
  }

  const trace = (offset: number, isBack = false) => {
    const line = isBack ? [...points].reverse() : points;
    for (const { x, y } of line) ctx.lineTo(x, y + offset);
  };
  const shade = (from: number, to: number, color: string) => {
    ctx.beginPath();
    trace(from);
    trace(to, true);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  };
  shade(-half, half, 'rgba(24, 12, 4, 0.14)');
  shade(half, half + thickness, 'rgba(12, 6, 2, 0.58)');

  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = isSelected
    ? SELECTED
    : WORLDS[HELP_LEVEL.worldId].bridgeGlow;
  ctx.lineWidth = isSelected ? 3 : 2;
  for (const offset of [-half, half]) {
    ctx.beginPath();
    trace(offset);
    ctx.stroke();
  }
}

/** Plato de luz de la salida. */
function drawPlate(
  ctx: CanvasRenderingContext2D,
  view: HelpView,
  art: HelpArt
) {
  const { toX, toY, scale } = view;
  const x = toX(getLaunchX(HELP_LEVEL));
  const y = toY(HELP_LEVEL.startY);
  ctx.save();
  ctx.globalAlpha = 0.35;
  ctx.globalCompositeOperation = 'lighter';
  drawCentred(ctx, art.halo, x, y - 0.6 * scale, 3 * scale);
  ctx.restore();

  const rx = 0.86 * scale;
  const ry = 0.2 * scale;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, 2 * Math.PI);
  ctx.save();
  ctx.fillStyle = 'rgba(217, 164, 65, 0.4)';
  ctx.fill();
  ctx.clip();
  ctx.globalAlpha = 0.8;
  drawCentred(ctx, art.mist, x, y, 2 * rx, 2 * ry);
  ctx.restore();
  ctx.strokeStyle = '#e8b85c';
  ctx.lineWidth = 2;
  ctx.stroke();
}

/** Peana de piedra y esfera de la meta. */
function drawGoal(
  ctx: CanvasRenderingContext2D,
  view: HelpView,
  art: HelpArt,
  flash: number
) {
  const { toX, toY, scale } = view;
  const x = toX(getGoalX(HELP_LEVEL) + 0.3);
  const y = toY(HELP_LEVEL.goalY);
  const width = 2 * scale;
  const half = (TOP_VIEW / 2) * scale;
  const { stone } = art;
  ctx.drawImage(
    stone,
    0,
    0,
    512,
    200,
    x - width / 2,
    y - half,
    width,
    2 * half
  );
  const front = 0.4 * scale;
  ctx.drawImage(stone, 0, 200, 512, 200, x - width / 2, y + half, width, front);
  ctx.fillStyle = 'rgba(12, 6, 2, 0.5)';
  ctx.fillRect(x - width / 2, y + half, width, front);

  const centre = y - (GOAL_RADIUS + 0.1) * scale;
  const radius = GOAL_RADIUS * scale;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = 0.35 + 0.65 * flash;
  drawCentred(ctx, art.halo, x, centre, radius * (3.4 + 1.6 * flash));
  ctx.restore();

  const glass = ctx.createRadialGradient(
    x - radius * 0.3,
    centre - radius * 0.35,
    radius * 0.1,
    x,
    centre,
    radius
  );
  glass.addColorStop(0, 'rgba(255, 236, 170, 0.75)');
  glass.addColorStop(0.6, 'rgba(214, 148, 40, 0.55)');
  glass.addColorStop(1, 'rgba(146, 84, 14, 0.75)');
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, centre, radius, 0, 2 * Math.PI);
  ctx.fillStyle = glass;
  ctx.fill();
  ctx.clip();
  drawCentred(ctx, art.mist, x, centre, 2 * radius);
  ctx.restore();
  drawCentred(ctx, art.emblem, x, centre, 2 * radius, radius);
}

/** La pesa de la gravedad, con las medidas de `GravityWeight`. */
function drawWeight(
  ctx: CanvasRenderingContext2D,
  view: HelpView,
  gravity: number
) {
  const { toX, toY, scale } = view;
  const anchor = getWeightAnchor(HELP_LEVEL);
  const x = toX(anchor.x);
  const y = toY(anchor.y - gravityToWeightDrop(gravity));
  const metal = ctx.createLinearGradient(
    x - 0.3 * scale,
    0,
    x + 0.3 * scale,
    0
  );
  metal.addColorStop(0, '#8a4b0c');
  metal.addColorStop(0.35, '#fbbf24');
  metal.addColorStop(1, '#7c3f0a');

  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x, toY(anchor.y));
  ctx.lineTo(x, y - 0.34 * scale);
  ctx.stroke();
  ctx.strokeStyle = '#fbbf24';
  ctx.beginPath();
  ctx.arc(x, y - 0.26 * scale, 0.09 * scale, 0, 2 * Math.PI);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(x - 0.24 * scale, y - 0.2 * scale);
  ctx.lineTo(x + 0.24 * scale, y - 0.2 * scale);
  ctx.lineTo(x + 0.3 * scale, y + 0.2 * scale);
  ctx.lineTo(x, y + 0.46 * scale);
  ctx.lineTo(x - 0.3 * scale, y + 0.2 * scale);
  ctx.closePath();
  ctx.fillStyle = metal;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.stroke();
}

/** Mitad del aro del rebote: la de atrás va por detrás de Möbius. */
function drawRing(
  ctx: CanvasRenderingContext2D,
  view: HelpView,
  restitution: number,
  isFront: boolean
) {
  const { toX, toY, scale } = view;
  const x = toX(getLaunchX(HELP_LEVEL));
  const base = getRingBase(HELP_LEVEL);
  ctx.strokeStyle = CYAN;
  if (!isFront) {
    ctx.save();
    ctx.globalAlpha = 0.6;
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(x, toY(base));
    ctx.lineTo(x, toY(base + restitutionToBounce(MAX_RESTITUTION)));
    ctx.stroke();
    ctx.restore();
  }
  ctx.lineWidth = 0.12 * scale;
  ctx.beginPath();
  ctx.ellipse(
    x,
    toY(base + restitutionToBounce(restitution)),
    0.42 * scale,
    0.16 * scale,
    0,
    isFront ? 0 : Math.PI,
    isFront ? Math.PI : 2 * Math.PI
  );
  ctx.stroke();
}

function drawMobius(
  ctx: CanvasRenderingContext2D,
  view: HelpView,
  art: HelpArt,
  { x, y, angle, opacity }: HelpFrame['mobius']
) {
  const { toX, toY, scale } = view;
  ctx.save();
  ctx.globalAlpha = opacity;
  ctx.translate(toX(x), toY(y));
  ctx.save();
  ctx.rotate(-angle);
  drawCentred(ctx, art.mobius, 0, 0, 1.18 * scale);
  ctx.restore();
  drawCentred(ctx, art.euler, 0, 0, 0.85 * scale);
  ctx.restore();
}

/** Las mismas puntas que `LaunchArrows`. */
function drawArrows(
  ctx: CanvasRenderingContext2D,
  view: HelpView,
  { mobius, launch }: HelpFrame
) {
  if (!launch) return;
  const { toX, toY, scale } = view;
  ctx.save();
  ctx.translate(toX(mobius.x), toY(mobius.y));
  ctx.rotate(-launch.angle);
  ctx.scale(scale, scale);
  ctx.fillStyle = CYAN;
  launchArrows(launch.speed).forEach(({ distance, strength }, i) => {
    ctx.globalAlpha = (0.4 + (0.45 * i) / (MAX_ARROWS - 1)) * strength;
    ctx.beginPath();
    ctx.moveTo(distance - 0.2, 0.24);
    ctx.lineTo(distance + 0.02, 0.24);
    ctx.lineTo(distance + 0.28, 0);
    ctx.lineTo(distance + 0.02, -0.24);
    ctx.lineTo(distance - 0.2, -0.24);
    ctx.lineTo(distance + 0.06, 0);
    ctx.closePath();
    ctx.fill();
  });
  ctx.restore();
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
  { toX, toY }: HelpView,
  { x, y, fingers, isDown, opacity }: HelpPointer,
  isTouch: boolean
) {
  if (opacity <= 0) return;
  ctx.save();
  ctx.translate(toX(x), toY(y));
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
  { toX, toY }: HelpView,
  { y, opacity }: HelpPointer,
  turn: number
) {
  ctx.save();
  ctx.globalAlpha = opacity;
  ctx.translate(toX(0), toY(y));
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

export function drawHelp(
  ctx: CanvasRenderingContext2D,
  view: HelpView,
  art: HelpArt,
  page: HelpPage['id'],
  frame: HelpFrame,
  input: HelpInput
) {
  ctx.clearRect(0, 0, view.width, view.height);
  if (page === 'launch') {
    drawPlate(ctx, view, art);
    drawGoal(ctx, view, art, frame.goalFlash);
    drawBridge(ctx, view, art, frame.segment, false);
    drawWeight(ctx, view, frame.gravity);
    if (frame.isRingOpen) drawRing(ctx, view, frame.restitution, false);
    drawMobius(ctx, view, art, frame.mobius);
    if (frame.isRingOpen) drawRing(ctx, view, frame.restitution, true);
    drawArrows(ctx, view, frame);
  } else {
    drawBridge(ctx, view, art, frame.segment, true);
  }
  if (input === 'none') return;
  if (input === 'wheel') {
    const [pointer] = frame.pointers;
    const turn = Math.sin(performance.now() / 160);
    if (pointer) drawWheel(ctx, view, { ...pointer, y: 0.35 }, turn);
    return;
  }
  for (const pointer of frame.pointers) {
    drawPointer(ctx, view, pointer, input === 'touch');
  }
}
