import { clamp } from './math';
import type { SegmentDef, SegmentKind } from './piecewise';

export type WorldId =
  | 'sine-temple'
  | 'fractal-jungle'
  | 'gravity-chamber'
  | 'infinite-bridge'
  | 'chaos-ruins';

export type ObstacleKind = 'sawblade' | 'broken-wall' | 'guillotine';

export interface WorldTheme {
  id: WorldId;
  name: string;
  subtitle: string;
  background: string;
  accentColor: string;
  bridgeGlow: string;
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
  /** Fórmula que flota dentro del orbe de la meta. */
  goalSymbol: string;
  /** `mission` y `tip` no se muestran todavía: reservados para los niveles. */
  mission: string;
  tip: string;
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
    name: 'El templo del seno',
    subtitle: 'Funciones trigonométricas',
    background: '/backgrounds/bg-sine-temple.webp',
    accentColor: '#6d5df6',
    bridgeGlow: '#7dd3fc',
  },
  'fractal-jungle': {
    id: 'fractal-jungle',
    name: 'La jungla fractal',
    subtitle: 'Fractales',
    background: '/backgrounds/bg-fractal-jungle.webp',
    accentColor: '#10b981',
    bridgeGlow: '#34d399',
  },
  'gravity-chamber': {
    id: 'gravity-chamber',
    name: 'La cámara de la gravedad',
    subtitle: 'Física y gravedad',
    background: '/backgrounds/bg-gravity-chamber.webp',
    accentColor: '#f59e0b',
    bridgeGlow: '#fbbf24',
  },
  'infinite-bridge': {
    id: 'infinite-bridge',
    name: 'El puente infinito',
    subtitle: 'Límites e infinitos',
    background: '/backgrounds/bg-infinite-bridge.webp',
    accentColor: '#0ea5e9',
    bridgeGlow: '#38bdf8',
  },
  'chaos-ruins': {
    id: 'chaos-ruins',
    name: 'Las ruinas del caos',
    subtitle: 'Sistemas dinámicos',
    background: '/backgrounds/bg-chaos-ruins.webp',
    accentColor: '#ec4899',
    bridgeGlow: '#f472b6',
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
    name: 'El puente del seno',
    goalSymbol: 'sin(x)',
    mission: 'Diseña un camino por tramos que lleve a Möbius hasta la meta.',
    tip: 'Combina una recta y una onda seno para recoger las 3 reliquias doradas.',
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
    name: 'El arco de resonancia',
    goalSymbol: 'cos(x)',
    mission: 'Salva el muro derruido del centro elevando el arco del puente.',
    tip: 'Usa una onda seno en el primer tramo para pasar por encima del muro.',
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
    name: 'Armónicos en la selva',
    goalSymbol: '∑ sin(2ⁿx)',
    mission:
      'Pasa sobre la sierra y cruza bajo la guillotina cuando esté arriba.',
    tip: 'Construye los 3 tramos desde cero; ya tienes Coseno y Salto desbloqueados.',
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
    name: 'El paso de Weierstrass',
    goalSymbol: 'z² + c',
    mission: 'Supera el muro en ruinas y pasa por debajo de la sierra.',
    tip: 'Necesitas altura al principio y una bajada suave en los tramos finales.',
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
    name: 'El valle parabólico',
    goalSymbol: '½ g t²',
    mission: 'Pasa bajo las sierras colgantes y por encima del muro del valle.',
    tip: 'Usa Parábola en el tramo central para coger impulso sin frenarte.',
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
    name: 'La honda orbital',
    goalSymbol: 'F = m·g',
    mission:
      'Salva el muro, esquiva la guillotina y llega a la cámara superior.',
    tip: 'Combina parábola y recta, y lanza cuando la guillotina esté arriba.',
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
    name: 'El vuelo asintótico',
    goalSymbol: 'lim x→∞',
    mission:
      'Desciende por la curva asintótica entre el muro, la sierra y la guillotina.',
    tip: 'Tanh crea transiciones suaves entre alturas distintas sin perder estabilidad.',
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
    name: 'El horizonte del sinc',
    goalSymbol: 'sin(x)/x',
    mission: 'Domina los 4 tramos a través de un slalom de cuatro trampas.',
    tip: 'Combina Tanh y Parábola para pasar por debajo de la guillotina y sobre la sierra.',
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
    name: 'El valle del atractor',
    goalSymbol: 'dx/dt',
    mission: 'Cruza el abismo volcánico sorteando cuatro trampas.',
    tip: 'Ya tienes el modo Libre f(x) desbloqueado por si quieres escribir tu propia fórmula.',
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
    name: 'El gran círculo final',
    goalSymbol: '∮ f(x)dx',
    mission:
      'Supera el corredor final de cinco trampas hasta el templo definitivo.',
    tip: 'Usa todos los tipos de tramo disponibles y recoge las 3 reliquias para el 100%.',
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
  const safe = clamp(index, 0, LEVELS.length - 1);
  return LEVELS[safe]!;
}
