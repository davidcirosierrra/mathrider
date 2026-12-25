import {
  getBridgeDomain,
  getLaunchX,
  getLaunchY,
  getRingBase,
  getWeightAnchor,
  LEDGE_EDGE,
  MOBIUS_RADIUS,
} from './launchPad';
import { pinchRange, slideParam } from './gestures';
import { getLevelByIndex, type LevelDef } from './levels';
import { clamp } from './math';
import {
  bounceToRestitution,
  gravityToWeightDrop,
  launchVelocity,
  PHYSICS_FROM_LEVEL,
  pullToLaunch,
  restitutionToBounce,
  weightDropToGravity,
  type LaunchSpec,
} from './physicsControls';
import {
  changeKind,
  evaluateSegments,
  getOrigin,
  nextKind,
  recentre,
  reshape,
  withOrigin,
  type SegmentDef,
  type SegmentKind,
} from './piecewise';

export const HELP_KEY = 'mathrider_help_v1';
/** El tutorial que iba dentro de las fases. */
export const OLD_TUTORIAL_KEY = 'mathrider_tutorial_v1';

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

/** Ya vio la ayuda, o aprendió a lanzar con el tutorial de antes. */
export function isHelpKnown(help: unknown, oldTutorial: unknown): boolean {
  if (isRecord(help) && help.isSeen === true) return true;
  if (!isRecord(oldTutorial)) return false;
  const { seen } = oldTutorial;
  return Array.isArray(seen) && seen.includes('launch');
}

export type HelpStepId =
  | 'pull'
  | 'gravity'
  | 'bounce'
  | 'height'
  | 'edge'
  | 'shift'
  | 'shape'
  | 'frequency'
  | 'width'
  | 'kind';

interface HelpStep {
  id: HelpStepId;
  label: string;
  touch: string;
  mouse: string;
  note?: string;
}

export interface HelpPage {
  id: 'launch' | 'segment';
  title: string;
  steps: HelpStep[];
}

const PHYSICS_NOTE = `Desde la fase ${PHYSICS_FROM_LEVEL}`;

export const HELP_PAGES: [HelpPage, HelpPage] = [
  {
    id: 'launch',
    title: 'El tiro',
    steps: [
      {
        id: 'pull',
        label: 'Tirar',
        touch: 'Tira de Moebius hacia atrás y suelta',
        mouse: 'Tira de Moebius hacia atrás y suelta',
      },
      {
        id: 'gravity',
        label: 'Gravedad',
        touch: 'Baja la pesa: más gravedad',
        mouse: 'Baja la pesa: más gravedad',
        note: PHYSICS_NOTE,
      },
      {
        id: 'bounce',
        label: 'Rebote',
        touch: 'Toca a Moebius y sube el aro: más rebote',
        mouse: 'Pulsa a Moebius y sube el aro: más rebote',
        note: PHYSICS_NOTE,
      },
    ],
  },
  {
    id: 'segment',
    title: 'El tramo',
    steps: [
      {
        id: 'height',
        label: 'Altura',
        touch: 'Un dedo arriba o abajo',
        mouse: 'Arrastra arriba o abajo',
      },
      {
        id: 'edge',
        label: 'Extremo',
        touch: 'Un dedo a los lados, cerca del extremo',
        mouse: 'Arrastra a los lados, cerca del extremo',
      },
      {
        id: 'shift',
        label: 'Desplazar',
        touch: 'Un dedo a los lados, en el centro',
        mouse: 'Arrastra a los lados, en el centro',
      },
      {
        id: 'shape',
        label: 'Forma',
        touch: 'Dos dedos arriba o abajo',
        mouse: 'Mayúsculas y rueda',
      },
      {
        id: 'frequency',
        label: 'Frecuencia',
        touch: 'Dos dedos a los lados',
        mouse: 'En el panel de abajo',
      },
      {
        id: 'width',
        label: 'Ancho',
        touch: 'Pellizca a los lados',
        mouse: 'Rueda',
      },
      {
        id: 'kind',
        label: 'Función',
        touch: 'Doble toque',
        mouse: 'Doble clic',
      },
    ],
  },
];

/** Fase de mentira, con las medidas de las de verdad. */
export const HELP_LEVEL: LevelDef = {
  ...getLevelByIndex(0),
  id: 'help',
  number: PHYSICS_FROM_LEVEL,
  domain: [-4.4, 4.4],
  startY: 2.2,
  goalY: 2,
  obstacles: [],
  collectibles: [],
};

/** Un tramo suelto, sin salida cerca que lo recorte. */
export const HELP_SEGMENT_LEVEL: LevelDef = {
  ...HELP_LEVEL,
  domain: [-20, 20],
};

const [BRIDGE_START, BRIDGE_END] = getBridgeDomain(HELP_LEVEL);

const LAUNCH_BRIDGE: SegmentDef = {
  id: 'help-launch',
  xStart: BRIDGE_START,
  xEnd: BRIDGE_END,
  x0: 0,
  kind: 'cos',
  a: -0.6,
  b: 0.65,
  y0: 0.9,
  customExpr: '0',
  exprX0: 0,
};

const EDITED: SegmentDef = {
  ...LAUNCH_BRIDGE,
  id: 'help-segment',
  xStart: -4,
  xEnd: 4,
  kind: 'sin',
  a: 0.9,
  b: 0.9,
  y0: 2,
  shapeMemory: { parabola: { a: 0.1, b: 0 } },
};
const KINDS: SegmentKind[] = ['sin', 'parabola', 'tanh'];

/** Menos que en un móvil: exagera el recorrido para que se vea el vector. */
const PX_PER_UNIT = 30;
/** Media separación entre dos dedos juntos. */
const PAIR = 0.45;
/** Lo que tarda en apagarse la onda de un toque. */
const RIPPLE_SECONDS = 0.55;
const START_GRAVITY = 6;
const START_RESTITUTION = 0.15;
const BOUNCE_SECONDS = 0.9;

export type HelpField = 'y0' | 'x0' | 'a' | 'b' | 'xEnd' | 'range';

export interface HelpPoint {
  x: number;
  y: number;
}

/** Un gesto dibujado como geometría: cada dedo es un punto. */
export interface HelpGesture {
  /** Uno por dedo; si son dos, los une un segmento. */
  points: [HelpPoint] | [HelpPoint, HelpPoint];
  /** Dónde empezó: de ahí al punto (o al medio de los dos) va el vector. */
  from?: HelpPoint;
  /** Goma de Möbius al dedo, al tirar. */
  anchor?: HelpPoint;
  /** Lo que cambia: el desplazamiento o la distancia entre los dos puntos. */
  label?: 'Δx' | 'Δy' | 'd';
  /** Lado libre para la etiqueta: 1 es a la derecha o debajo. */
  side: 1 | -1;
  /** De −1 a 1, para dibujarlo como giro de rueda en escritorio. */
  turn: number;
  /** Ondas de los toques, de 0 a 1 según se abren. */
  ripples: number[];
  isDown: boolean;
  opacity: number;
}

/** Lo que hay que dibujar en un instante de una demostración. */
export interface HelpFrame {
  segment: SegmentDef;
  field?: HelpField;
  gesture: HelpGesture;
  launch: LaunchSpec | null;
  gravity: number;
  restitution: number;
  isRingOpen: boolean;
  /** Centro de Möbius, lo rodado en radianes y si se ve. */
  mobius: { x: number; y: number; angle: number; opacity: number };
  /** De 0 a 1: el destello de la meta al llegar. */
  goalFlash: number;
}

export function helpSeconds(id: HelpStepId): number {
  return id === 'pull' ? 5.2 : 4.4;
}

/** De 0 a 1, suave, entre dos instantes. */
function ramp(t: number, from: number, to: number): number {
  const k = clamp((t - from) / (to - from), 0, 1);
  return k * k * (3 - 2 * k);
}

/** Va a 1, pasa a −1 y vuelve a 0: cada vuelta empieza como acabó. */
const sway = (t: number) => Math.sin(2 * Math.PI * ramp(t, 0.8, 3.7));

/** Ondas de los toques dados en esos instantes. */
function ripplesAt(t: number, taps: number[]): number[] {
  return taps
    .map((tap) => (t - tap) / RIPPLE_SECONDS)
    .filter((progress) => progress > 0 && progress < 1);
}

const PULL = { dx: -2, dy: -0.35 };
const RELEASE_AT = 2.4;
const ROLL_STEP = 1 / 60;

/** Möbius rodando sin rozamiento por el puente de la ayuda. */
function createRoll(): { x: number; y: number; angle: number }[] {
  const { evaluate } = evaluateSegments([LAUNCH_BRIDGE])[0]!;
  const height = (x: number) => evaluate(x) ?? 0;
  const { speed, angle: aim } = pullToLaunch(PULL.dx, PULL.dy)!;
  const v0 = Math.hypot(...launchVelocity(speed, aim));
  const { gravity } = HELP_LEVEL.defaultPhysics;
  const startX = getLaunchX(HELP_LEVEL);
  const startY = height(startX);
  const path: { x: number; y: number; angle: number }[] = [];
  let x = startX;
  let angle = 0;
  while (x < BRIDGE_END + LEDGE_EDGE) {
    const slope = (height(x + 0.01) - height(x - 0.01)) / 0.02;
    const length = Math.hypot(1, slope);
    // De la peana al puente hay un escalón pequeño
    const drop = getLaunchY(HELP_LEVEL) - startY - MOBIUS_RADIUS;
    path.push({
      x: x - (slope / length) * MOBIUS_RADIUS * ramp(x, startX, startX + 1),
      y:
        height(x) +
        MOBIUS_RADIUS / length +
        drop * (1 - ramp(x, startX, startX + 1)),
      angle,
    });
    const v = Math.sqrt(
      Math.max(1, v0 * v0 + 2 * gravity * (startY - height(x)))
    );
    x += (v * ROLL_STEP) / length;
    angle -= (v * ROLL_STEP) / MOBIUS_RADIUS;
  }
  return path;
}

const ROLL = createRoll();
const ARRIVE_AT = RELEASE_AT + ROLL.length * ROLL_STEP;

function pullFrame(t: number, base: HelpFrame): HelpFrame {
  const { x, y } = base.mobius;
  const isDown = t > 0.6 && t < RELEASE_AT;
  const pulled = ramp(t, 0.7, 1.9);
  const pull = { dx: PULL.dx * pulled, dy: PULL.dy * pulled };
  const gesture: HelpGesture = {
    ...base.gesture,
    points: [{ x: x + pull.dx, y: y + pull.dy }],
    anchor: isDown ? { x, y } : undefined,
    isDown,
    opacity: ramp(t, 0.1, 0.5) - ramp(t, RELEASE_AT, RELEASE_AT + 0.3),
  };
  const step = Math.floor((t - RELEASE_AT) / ROLL_STEP);
  const rolled = ROLL[clamp(step, 0, ROLL.length - 1)]!;
  const mobius =
    t < RELEASE_AT
      ? { ...base.mobius, opacity: ramp(t, 0, 0.3) }
      : { ...rolled, opacity: 1 - ramp(t, ARRIVE_AT, ARRIVE_AT + 0.25) };
  return {
    ...base,
    gesture,
    launch: isDown ? pullToLaunch(pull.dx, pull.dy) : null,
    mobius,
    goalFlash:
      ramp(t, ARRIVE_AT, ARRIVE_AT + 0.25) -
      ramp(t, ARRIVE_AT + 0.4, ARRIVE_AT + 1.2),
  };
}

function gravityFrame(t: number, base: HelpFrame): HelpFrame {
  const anchor = getWeightAnchor(HELP_LEVEL);
  const from = gravityToWeightDrop(START_GRAVITY);
  const drop = from + 0.95 * (ramp(t, 0.8, 2) - ramp(t, 2.6, 3.6));
  return {
    ...base,
    gravity: weightDropToGravity(drop),
    gesture: {
      ...base.gesture,
      points: [{ x: anchor.x, y: anchor.y - drop }],
      from: { x: anchor.x, y: anchor.y - from },
      label: 'Δy',
      ...touching(t, 0.7, 3.7),
    },
  };
}

const RING_OPENS_AT = 0.9;
const RING_CLOSES_AT = 4.2;

function bounceFrame(t: number, base: HelpFrame): HelpFrame {
  const ring = getRingBase(HELP_LEVEL);
  const from = restitutionToBounce(START_RESTITUTION);
  const bounce = from + 0.75 * ramp(t, 1.9, 3);
  const restitution = bounceToRestitution(bounce);
  const isRingOpen = t > RING_OPENS_AT && t < RING_CLOSES_AT;
  // El bote de `bounceAt` cambia de ritmo con la altura y daría saltos
  const phase = ((t - RING_OPENS_AT) / BOUNCE_SECONDS) % 1;
  const height = isRingOpen ? 4 * phase * (1 - phase) * bounce : 0;
  // Primero en Möbius y luego en el aro, por un lado para que se vean los dos
  const x = base.mobius.x + 0.42 * ramp(t, 1.1, 1.6);
  const y = base.mobius.y + (ring + bounce - base.mobius.y) * ramp(t, 1.1, 1.6);
  return {
    ...base,
    restitution,
    isRingOpen,
    mobius: { ...base.mobius, y: base.mobius.y + height },
    gesture: {
      ...base.gesture,
      points: [{ x, y }],
      from: t > 1.75 ? { x, y: ring + from } : undefined,
      label: 'Δy',
      ripples: ripplesAt(t, [0.75]),
      isDown: (t > 0.7 && t < 0.95) || (t > 1.75 && t < 3.4),
      opacity: ramp(t, 0.1, 0.4) - ramp(t, 3.5, 3.8),
    },
  };
}

function touching(t: number, from: number, to: number) {
  return {
    isDown: t > from && t < to,
    opacity: ramp(t, from - 0.6, from - 0.2) - ramp(t, to + 0.1, to + 0.5),
  };
}

function segmentFrame(
  id: Exclude<HelpStepId, 'pull' | 'gravity' | 'bounce'>,
  t: number,
  base: HelpFrame
): HelpFrame {
  const move = sway(t);
  const touch = touching(t, 0.7, 3.8);
  // En su centro el tramo vale siempre `y0`: ahí se apoya el dedo
  const centre = { x: 0, y: EDITED.y0 };
  const gesture: HelpGesture = {
    ...base.gesture,
    ...touch,
    points: [centre],
    from: centre,
    turn: move,
  };
  const show = (
    segment: SegmentDef,
    field: HelpField,
    changes: Partial<HelpGesture>
  ): HelpFrame => ({
    ...base,
    segment,
    field: touch.isDown ? field : undefined,
    gesture: { ...gesture, ...changes },
  });
  const pair = (x: number, y: number, reach: number): HelpGesture['points'] => [
    { x: x - reach, y },
    { x: x + reach, y },
  ];
  /** El lado al que no va la curva al desplazarse a derecha o izquierda. */
  const side = move < 0 ? -1 : 1;
  const slide = (key: 'a' | 'b', px: number) =>
    reshape(EDITED, key, slideParam(recentre(EDITED), key, px) ?? EDITED[key]);

  switch (id) {
    case 'height': {
      const y = EDITED.y0 + move * 0.95;
      return show({ ...EDITED, y0: y }, 'y0', {
        points: [{ x: 0, y }],
        label: 'Δy',
        side,
      });
    }
    case 'edge': {
      const dx = move * 1.2;
      const x = EDITED.xEnd - 0.4;
      const y = evaluateSegments([EDITED])[0]!.evaluate(x) ?? EDITED.y0;
      return show({ ...EDITED, xEnd: EDITED.xEnd + dx }, 'xEnd', {
        points: [{ x: x + dx, y }],
        from: { x, y },
        label: 'Δx',
        // Aquí la curva baja: el hueco queda al revés que en el centro
        side: move < 0 ? 1 : -1,
      });
    }
    case 'shift': {
      const x = move * 1.2;
      return show(withOrigin(EDITED, getOrigin(EDITED) + x), 'x0', {
        points: [{ x, y: EDITED.y0 }],
        label: 'Δx',
        side,
      });
    }
    case 'shape': {
      const px = move * 28;
      return show(slide('a', px), 'a', {
        points: pair(0, EDITED.y0 + px / PX_PER_UNIT, PAIR),
        label: 'Δy',
        side: -1,
      });
    }
    case 'frequency': {
      const px = move * 32;
      const x = px / PX_PER_UNIT;
      return show(slide('b', px), 'b', {
        // Uno sobre otro: de lado taparían el vector
        points: [
          { x, y: EDITED.y0 + PAIR },
          { x, y: EDITED.y0 - PAIR },
        ],
        label: 'Δx',
        side,
      });
    }
    case 'width': {
      const spread = move * 1.6;
      const [xStart, xEnd] = pinchRange(EDITED, spread);
      return show({ ...EDITED, xStart, xEnd }, 'range', {
        points: pair(0, EDITED.y0, 1.6 + spread / 2),
        from: undefined,
        label: 'd',
      });
    }
    case 'kind': {
      let segment = EDITED;
      const doubles = [0.9, 2.5];
      const taps = doubles.flatMap((at) => [at, at + 0.24]);
      for (const at of doubles) {
        if (t < at + 0.36) continue;
        segment = changeKind(segment, nextKind(KINDS, segment.kind));
      }
      return {
        ...base,
        segment,
        gesture: {
          ...gesture,
          from: undefined,
          isDown: taps.some((tap) => t > tap && t < tap + 0.12),
          ripples: ripplesAt(t, taps),
        },
      };
    }
  }
}

/** Instante `t`, en segundos, de la demostración de un gesto. */
export function getHelpFrame(id: HelpStepId, t: number): HelpFrame {
  const isLaunch = id === 'pull' || id === 'gravity' || id === 'bounce';
  const base: HelpFrame = {
    segment: isLaunch ? LAUNCH_BRIDGE : EDITED,
    gesture: {
      points: [{ x: getLaunchX(HELP_LEVEL), y: getLaunchY(HELP_LEVEL) }],
      side: 1,
      turn: 0,
      ripples: [],
      isDown: false,
      opacity: 0,
    },
    launch: null,
    gravity: START_GRAVITY,
    restitution: START_RESTITUTION,
    isRingOpen: false,
    mobius: {
      x: getLaunchX(HELP_LEVEL),
      y: getLaunchY(HELP_LEVEL),
      angle: 0,
      opacity: 1,
    },
    goalFlash: 0,
  };
  if (id === 'pull') return pullFrame(t, base);
  if (id === 'gravity') return gravityFrame(t, base);
  if (id === 'bounce') return bounceFrame(t, base);
  return segmentFrame(id, t, base);
}

/** Instante que mejor resume cada gesto, para quien no quiere animaciones. */
export function helpStillAt(id: HelpStepId): number {
  if (id === 'kind') return 2;
  if (id === 'pull') return 2.2;
  if (id === 'gravity') return 2.3;
  return id === 'bounce' ? 3.2 : 1.6;
}
