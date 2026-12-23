import type { EquationParams } from './mathEngine';
import type { SegmentDef, SegmentKind } from './piecewise';

export type WorldId =
  | 'sine-temple'
  | 'fractal-jungle'
  | 'gravity-chamber'
  | 'infinite-bridge'
  | 'chaos-ruins';

export type LandmarkType =
  | 'pi-temple'
  | 'fractal-tree'
  | 'gravity-rings'
  | 'infinite-pillars'
  | 'chaos-obelisks';

export type ObstacleKind = 'sawblade' | 'broken-wall' | 'guillotine';

export interface WorldTheme {
  id: WorldId;
  name: string;
  subtitle: string;
  accentColor: string;
  skyTop: string;
  skyBottom: string;
  fogColor: string;
  stoneColor: string;
  mossColor: string;
  bridgeGlow: string;
  sunColor: string;
  landmark: LandmarkType;
}

export interface ObstacleDef {
  kind: ObstacleKind;
  x: number;
  /** Sawblade: centre. Broken wall: top edge. Guillotine: blade edge when raised. */
  y: number;
}

export interface PhysicsDefaults {
  gravity: number;
  friction: number;
  restitution: number;
}

export interface LevelDef {
  id: string;
  number: number;
  worldId: WorldId;
  name: string;
  mission: string;
  tip: string;
  defaultEquation: string;
  equationTemplate: string;
  defaultParams: EquationParams;
  defaultPhysics: PhysicsDefaults;
  domain: [number, number];
  startY: number;
  goalY: number;
  initialSpeed: number;
  segmentCount: number;
  allowedKinds: SegmentKind[];
  initialSegments?: Partial<
    Pick<SegmentDef, 'kind' | 'a' | 'b' | 'y0' | 'customExpr'>
  >[];
  collectibles: [number, number][];
  obstacles?: ObstacleDef[];
}

export const WORLDS: Record<WorldId, WorldTheme> = {
  'sine-temple': {
    id: 'sine-temple',
    name: 'The Sine Temple',
    subtitle: 'Funciones trigonométricas',
    accentColor: '#6d5df6',
    skyTop: '#6aa4f8',
    skyBottom: '#f2e8ff',
    fogColor: '#dce6fb',
    stoneColor: '#d7b88c',
    mossColor: '#6aa84f',
    bridgeGlow: '#7dd3fc',
    sunColor: '#fff5d6',
    landmark: 'pi-temple',
  },
  'fractal-jungle': {
    id: 'fractal-jungle',
    name: 'The Fractal Jungle',
    subtitle: 'Fractales',
    accentColor: '#10b981',
    skyTop: '#38bdf8',
    skyBottom: '#d9f99d',
    fogColor: '#d4f4e4',
    stoneColor: '#b9a37c',
    mossColor: '#2f855a',
    bridgeGlow: '#34d399',
    sunColor: '#fef9c3',
    landmark: 'fractal-tree',
  },
  'gravity-chamber': {
    id: 'gravity-chamber',
    name: 'The Gravity Chamber',
    subtitle: 'Física y gravedad',
    accentColor: '#f59e0b',
    skyTop: '#4f46e5',
    skyBottom: '#fde68a',
    fogColor: '#e8dff7',
    stoneColor: '#c8b498',
    mossColor: '#7c9a5e',
    bridgeGlow: '#fbbf24',
    sunColor: '#fde68a',
    landmark: 'gravity-rings',
  },
  'infinite-bridge': {
    id: 'infinite-bridge',
    name: 'The Infinite Bridge',
    subtitle: 'Límites e infinitos',
    accentColor: '#0ea5e9',
    skyTop: '#2563eb',
    skyBottom: '#e0f2fe',
    fogColor: '#d8eefc',
    stoneColor: '#cfd8e3',
    mossColor: '#4da8a0',
    bridgeGlow: '#38bdf8',
    sunColor: '#e0f2fe',
    landmark: 'infinite-pillars',
  },
  'chaos-ruins': {
    id: 'chaos-ruins',
    name: 'The Chaos Ruins',
    subtitle: 'Sistemas dinámicos',
    accentColor: '#ec4899',
    skyTop: '#7c3aed',
    skyBottom: '#fed7aa',
    fogColor: '#f2dff5',
    stoneColor: '#c7a49a',
    mossColor: '#6d9b65',
    bridgeGlow: '#f472b6',
    sunColor: '#ffedd5',
    landmark: 'chaos-obelisks',
  },
};

export const WORLD_ORDER: WorldId[] = [
  'sine-temple',
  'fractal-jungle',
  'gravity-chamber',
  'infinite-bridge',
  'chaos-ruins',
];

export const LEVELS: LevelDef[] = [
  // World 1: The Sine Temple (Short distance: [-5.5, 5.5], 0 -> 1 obstacle)
  {
    id: 'sine-1',
    number: 1,
    worldId: 'sine-temple',
    name: 'The Sine Bridge',
    mission: 'Diseña un camino por tramos que lleve a Möbius hasta la meta.',
    tip: 'Combina una recta y una onda seno para recoger las 3 reliquias doradas.',
    defaultEquation: '0.6 * sin(0.6 * x) + 0.3 * cos(1.2 * x) + 1.0',
    equationTemplate:
      '{A} * sin({F} * x) + 0.5 * {A} * cos(2 * {F} * x) {D_SIGNED}',
    defaultParams: { amplitude: 0.6, frequency: 0.6, offset: 1.0 },
    defaultPhysics: { gravity: 9.81, friction: 0.35, restitution: 0.1 },
    domain: [-5.5, 5.5],
    startY: 2.3,
    goalY: 0.8,
    initialSpeed: 3.2,
    segmentCount: 2,
    allowedKinds: ['line', 'sin'],
    initialSegments: [
      { kind: 'line', a: -0.15, y0: 2.0 },
      { kind: 'sin', a: 0.5, b: 0.6 },
    ],
    collectibles: [
      [-2.8, 2.2],
      [0.0, 1.7],
      [3.0, 1.8],
    ],
    obstacles: [],
  },
  {
    id: 'sine-2',
    number: 2,
    worldId: 'sine-temple',
    name: 'Resonance Arch',
    mission: 'Salva el muro derruido del centro elevando el arco del puente.',
    tip: 'Usa una onda seno en el primer tramo para pasar por encima del muro.',
    defaultEquation: '0.4 * cos(0.5 * x) + 0.9',
    equationTemplate: '{A} * cos({F} * x) {D_SIGNED}',
    defaultParams: { amplitude: 0.4, frequency: 0.5, offset: 0.9 },
    defaultPhysics: { gravity: 9.81, friction: 0.28, restitution: 0.1 },
    domain: [-5.8, 5.8],
    startY: 2.5,
    goalY: 0.6,
    initialSpeed: 3.6,
    segmentCount: 2,
    allowedKinds: ['line', 'sin'],
    initialSegments: [
      { kind: 'sin', a: 0.7, b: 0.55, y0: 2.1 },
      { kind: 'line', a: -0.25 },
    ],
    collectibles: [
      [-2.6, 2.8],
      [0.0, 2.9],
      [3.2, 1.6],
    ],
    obstacles: [{ kind: 'broken-wall', x: 0, y: 2 }],
  },

  // World 2: The Fractal Jungle (Medium distance: [-6.8, 6.8], 2 obstacles)
  {
    id: 'fractal-1',
    number: 3,
    worldId: 'fractal-jungle',
    name: 'Canopy Harmonics',
    mission:
      'Pasa sobre la sierra y cruza bajo la guillotina cuando esté arriba.',
    tip: 'Construye los 3 tramos desde cero; ya tienes Coseno y Salto desbloqueados.',
    defaultEquation: '0.5 * sin(0.5 * x) + 0.25 * sin(1.0 * x) + 1.0',
    equationTemplate:
      '{A} * sin({F} * x) + 0.5 * {A} * sin(2 * {F} * x) + 0.25 * {A} * sin(4 * {F} * x) {D_SIGNED}',
    defaultParams: { amplitude: 0.5, frequency: 0.5, offset: 1.0 },
    defaultPhysics: { gravity: 9.81, friction: 0.26, restitution: 0.12 },
    domain: [-6.8, 6.8],
    startY: 2.6,
    goalY: 0.9,
    initialSpeed: 3.8,
    segmentCount: 3,
    allowedKinds: ['line', 'sin', 'cos', 'gap'],
    collectibles: [
      [-2.4, 2.3],
      [0.0, 2.0],
      [4.2, 1.6],
    ],
    obstacles: [
      { kind: 'sawblade', x: -2.4, y: 0.6 },
      { kind: 'guillotine', x: 2.2, y: 3.3 },
    ],
  },
  {
    id: 'fractal-2',
    number: 4,
    worldId: 'fractal-jungle',
    name: 'Weierstrass Crossing',
    mission: 'Supera el muro en ruinas y pasa por debajo de la sierra.',
    tip: 'Necesitas altura al principio y una bajada suave en los tramos finales.',
    defaultEquation:
      '-0.16 * x + 0.4 * cos(0.75 * x) + 0.18 * cos(1.5 * x) + 1.1',
    equationTemplate:
      '-0.16 * x + {A} * cos({F} * x) + 0.45 * {A} * cos(2 * {F} * x) {D_SIGNED}',
    defaultParams: { amplitude: 0.4, frequency: 0.75, offset: 1.1 },
    defaultPhysics: { gravity: 9.81, friction: 0.24, restitution: 0.1 },
    domain: [-7.0, 7.0],
    startY: 2.9,
    goalY: 0.3,
    initialSpeed: 3.9,
    segmentCount: 3,
    allowedKinds: ['line', 'sin', 'cos', 'gap'],
    collectibles: [
      [-2.8, 2.7],
      [1.8, 1.7],
      [4.8, 1.2],
    ],
    obstacles: [
      { kind: 'broken-wall', x: -2.8, y: 1.6 },
      { kind: 'sawblade', x: 1.8, y: 3.5 },
    ],
  },

  // World 3: The Gravity Chamber (Longer: [-8.0, 8.0], 3 obstacles)
  {
    id: 'gravity-1',
    number: 5,
    worldId: 'gravity-chamber',
    name: 'Parabolic Valley',
    mission: 'Pasa bajo las sierras colgantes y por encima del muro del valle.',
    tip: 'Usa Parábola en el tramo central para coger impulso sin frenarte.',
    defaultEquation: '0.045 * x^2 - 0.1 * x + 0.2',
    equationTemplate: '0.045 * {A} * x^2 - 0.1 * {F} * x {D_SIGNED}',
    defaultParams: { amplitude: 1.0, frequency: 1.0, offset: 0.2 },
    defaultPhysics: { gravity: 11.2, friction: 0.14, restitution: 0.12 },
    domain: [-8.0, 8.0],
    startY: 3.7,
    goalY: 1.9,
    initialSpeed: 4.1,
    segmentCount: 3,
    allowedKinds: ['line', 'sin', 'cos', 'parabola', 'gap'],
    collectibles: [
      [-3.2, 2.4],
      [0.0, 1.8],
      [3.4, 2.1],
    ],
    obstacles: [
      { kind: 'sawblade', x: -3.2, y: 4.4 },
      { kind: 'broken-wall', x: 0, y: 0.5 },
      { kind: 'sawblade', x: 3.4, y: 3.9 },
    ],
  },
  {
    id: 'gravity-2',
    number: 6,
    worldId: 'gravity-chamber',
    name: 'Orbital Slingshot',
    mission:
      'Salva el muro, esquiva la guillotina y llega a la cámara superior.',
    tip: 'Combina parábola y recta, y lanza cuando la guillotina esté arriba.',
    defaultEquation: '0.05 * x^2 - 0.08 * x - 0.4',
    equationTemplate: '0.05 * {A} * x^2 - 0.08 * {F} * x {D_SIGNED}',
    defaultParams: { amplitude: 1.0, frequency: 1.0, offset: -0.4 },
    defaultPhysics: { gravity: 11.8, friction: 0.1, restitution: 0.1 },
    domain: [-8.2, 8.2],
    startY: 3.5,
    goalY: 1.7,
    initialSpeed: 4.5,
    segmentCount: 3,
    allowedKinds: ['line', 'sin', 'cos', 'parabola', 'gap'],
    collectibles: [
      [-3.8, 2.8],
      [0.0, 2.1],
      [3.8, 2.2],
    ],
    obstacles: [
      { kind: 'broken-wall', x: -3.8, y: 1.6 },
      { kind: 'guillotine', x: 0, y: 3.4 },
      { kind: 'sawblade', x: 3.8, y: 4 },
    ],
  },

  // World 4: The Infinite Bridge (Wide span: [-9.2, 9.2], 3 -> 4 obstacles)
  {
    id: 'infinite-1',
    number: 7,
    worldId: 'infinite-bridge',
    name: 'Asymptote Glide',
    mission:
      'Desciende por la curva asintótica entre el muro, la sierra y la guillotina.',
    tip: 'Tanh crea transiciones suaves entre alturas distintas sin perder estabilidad.',
    defaultEquation: '-1.0 * tanh(0.35 * x) + 1.5',
    equationTemplate: '-{A} * tanh({F} * x) {D_SIGNED}',
    defaultParams: { amplitude: 1.0, frequency: 0.35, offset: 1.5 },
    defaultPhysics: { gravity: 9.81, friction: 0.2, restitution: 0.1 },
    domain: [-9.2, 9.2],
    startY: 3.0,
    goalY: 0.4,
    initialSpeed: 4.2,
    segmentCount: 4,
    allowedKinds: ['line', 'sin', 'cos', 'parabola', 'tanh', 'gap'],
    collectibles: [
      [-4.5, 2.3],
      [0.0, 1.8],
      [4.6, 1.1],
    ],
    obstacles: [
      { kind: 'broken-wall', x: -4.5, y: 0.8 },
      { kind: 'sawblade', x: 0, y: 3.6 },
      { kind: 'guillotine', x: 4.6, y: 2 },
    ],
  },
  {
    id: 'infinite-2',
    number: 8,
    worldId: 'infinite-bridge',
    name: 'Sinc Horizon',
    mission: 'Domina los 4 tramos a través de un slalom de cuatro trampas.',
    tip: 'Combina Tanh y Parábola para pasar por debajo de la guillotina y sobre la sierra.',
    defaultEquation: '1.2 * cos(0.55 * x) / (1 + 0.08 * x^2) - 0.12 * x + 1.2',
    equationTemplate:
      '{A} * cos({F} * x) / (1 + 0.08 * x^2) - 0.12 * x {D_SIGNED}',
    defaultParams: { amplitude: 1.2, frequency: 0.55, offset: 1.2 },
    defaultPhysics: { gravity: 9.81, friction: 0.18, restitution: 0.1 },
    domain: [-9.4, 9.4],
    startY: 2.9,
    goalY: 0.3,
    initialSpeed: 4.4,
    segmentCount: 4,
    allowedKinds: ['line', 'sin', 'cos', 'parabola', 'tanh', 'gap'],
    collectibles: [
      [-5.6, 2.4],
      [0.0, 1.8],
      [5.6, 1.5],
    ],
    obstacles: [
      { kind: 'sawblade', x: -5.6, y: 4.2 },
      { kind: 'guillotine', x: -2, y: 3.4 },
      { kind: 'sawblade', x: 2.2, y: -0.1 },
      { kind: 'broken-wall', x: 5.6, y: 0.3 },
    ],
  },

  // World 5: The Chaos Ruins (Epic span: [-10.5, 10.5], 4 -> 5 obstacles)
  {
    id: 'chaos-1',
    number: 9,
    worldId: 'chaos-ruins',
    name: 'Attractor Valley',
    mission: 'Cruza el abismo volcánico sorteando cuatro trampas.',
    tip: 'Ya tienes el modo Libre f(x) desbloqueado por si quieres escribir tu propia fórmula.',
    defaultEquation: '-0.14 * x + 0.65 * sin(0.6 * x) * cos(0.3 * x) + 1.3',
    equationTemplate:
      '-0.14 * x + {A} * sin({F} * x) * cos(0.5 * {F} * x) {D_SIGNED}',
    defaultParams: { amplitude: 0.65, frequency: 0.6, offset: 1.3 },
    defaultPhysics: { gravity: 10.4, friction: 0.16, restitution: 0.1 },
    domain: [-10.5, 10.5],
    startY: 3.1,
    goalY: 0.0,
    initialSpeed: 4.6,
    segmentCount: 4,
    allowedKinds: ['line', 'sin', 'cos', 'parabola', 'tanh', 'gap', 'custom'],
    collectibles: [
      [-6.4, 2.4],
      [-2.2, 2.5],
      [6.4, 1.4],
    ],
    obstacles: [
      { kind: 'guillotine', x: -6.4, y: 4.4 },
      { kind: 'sawblade', x: -2.2, y: 0.8 },
      { kind: 'broken-wall', x: 2.4, y: 1.1 },
      { kind: 'sawblade', x: 6.4, y: 3.4 },
    ],
  },
  {
    id: 'chaos-2',
    number: 10,
    worldId: 'chaos-ruins',
    name: 'The Great Circle Finale',
    mission:
      'Supera el corredor final de cinco trampas hasta el templo definitivo.',
    tip: 'Usa todos los tipos de tramo disponibles y recoge las 3 reliquias para el 100%.',
    defaultEquation: '-0.15 * x + 0.7 * cos(0.48 * x) + 1.3',
    equationTemplate: '-0.15 * x + {A} * cos({F} * x) {D_SIGNED}',
    defaultParams: { amplitude: 0.7, frequency: 0.48, offset: 1.3 },
    defaultPhysics: { gravity: 10.6, friction: 0.14, restitution: 0.1 },
    domain: [-10.8, 10.8],
    startY: 3.3,
    goalY: -0.1,
    initialSpeed: 4.9,
    segmentCount: 4,
    allowedKinds: ['line', 'sin', 'cos', 'parabola', 'tanh', 'gap', 'custom'],
    collectibles: [
      [-7.0, 2.6],
      [0.0, 1.3],
      [7.0, 1.6],
    ],
    obstacles: [
      { kind: 'sawblade', x: -7, y: 0.7 },
      { kind: 'broken-wall', x: -3.6, y: 0.3 },
      { kind: 'sawblade', x: 0, y: 2.7 },
      { kind: 'guillotine', x: 3.6, y: 4.3 },
      { kind: 'sawblade', x: 7, y: 3.9 },
    ],
  },
];

export function getLevelByIndex(index: number): LevelDef {
  const safe = Math.max(0, Math.min(LEVELS.length - 1, index));
  return LEVELS[safe]!;
}
