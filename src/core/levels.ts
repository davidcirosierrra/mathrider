import type { FamousEquation } from './equations';
import { clamp } from './math';
import type { SegmentDef, SegmentKind } from './piecewise';
import type { ZoneDef } from './zones';

export type WorldId =
  | 'sine-temple'
  | 'fractal-jungle'
  | 'gravity-chamber'
  | 'infinite-bridge'
  | 'chaos-ruins';

export type ObstacleKind = 'sawblade' | 'broken-wall' | 'column' | 'guillotine';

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
  /** Sierra: centro. Muro: borde de arriba. Columna: borde de abajo. Guillotina: filo, subida. */
  y: number;
  /** Sierra que sube y baja: lo que se aparta de `y`. */
  travel?: number;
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
  /** Se completa cogiendo todas las reliquias en el mismo tiro. */
  equation: FamousEquation;
  defaultPhysics: PhysicsDefaults;
  domain: [number, number];
  startY: number;
  goalY: number;
  initialSpeed: number;
  segmentCount: number;
  allowedKinds: SegmentKind[];
  zones?: ZoneDef[];
  isGravityLocked?: boolean;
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
  // Mundo 1: bajar y volver a subir, primero con una curva y luego con dos
  {
    id: 'sine-1',
    number: 1,
    worldId: 'sine-temple',
    name: 'El puente del seno',
    goalSymbol: 'sin(x)',
    equation: {
      name: 'Identidad de Pitágoras',
      use: 'Gira objetos en una pantalla sin deformarlos, como el escenario de este juego.',
      parts: ['sin^{2}x', '+ cos^{2}x', '= 1'],
    },
    defaultPhysics: { gravity: 9.81, friction: 0.35, restitution: 0.1 },
    domain: [-5.5, 5.5],
    startY: 2.3,
    goalY: 0.8,
    initialSpeed: 3.2,
    segmentCount: 2,
    allowedKinds: ['line', 'sin'],
    initialSegments: [
      { kind: 'line', a: -0.15, y0: 2.0 },
      { kind: 'sin', a: 1.2, b: 0.57, y0: 0 },
    ],
    collectibles: [
      [-2.6, 1.9],
      [0.0, 1.7],
      [2.7, 3.2],
    ],
    obstacles: [
      { kind: 'column', x: -2.6, y: 3.0 },
      { kind: 'broken-wall', x: 2.7, y: 2.2 },
    ],
  },
  {
    id: 'sine-2',
    number: 2,
    worldId: 'sine-temple',
    name: 'El arco de resonancia',
    goalSymbol: 'cos(x)',
    equation: {
      name: 'Fórmula de Euler',
      use: 'Describe las ondas con las que tu wifi lleva los datos.',
      parts: ['e^{ix}', '= cos x', '+ i sin x'],
    },
    defaultPhysics: { gravity: 9.81, friction: 0.28, restitution: 0.1 },
    domain: [-6.6, 6.6],
    startY: 2.5,
    goalY: 0.6,
    initialSpeed: 3.6,
    segmentCount: 2,
    allowedKinds: ['line', 'sin'],
    initialSegments: [
      { kind: 'sin', a: 0.4, b: 0.5, y0: 2.1 },
      { kind: 'sin', a: 0.4, b: 0.5, y0: 1.2 },
    ],
    collectibles: [
      [-3.8, 3.5],
      [0.0, 1.5],
      [3.8, 2.8],
    ],
    obstacles: [
      { kind: 'broken-wall', x: -3.8, y: 2.4 },
      { kind: 'sawblade', x: 0, y: 3.8 },
      { kind: 'broken-wall', x: 3.8, y: 1.6 },
    ],
  },

  // Mundo 2: pasos estrechos
  {
    id: 'fractal-1',
    number: 3,
    worldId: 'fractal-jungle',
    name: 'Armónicos en la selva',
    goalSymbol: '∑ sin(2ⁿx)',
    equation: {
      name: 'Problema de Basilea',
      use: 'Dos números al azar no comparten divisores el 61 % de las veces: es 6/π².',
      parts: ['Σ_{n=1}^{∞}', '1/n^{2}', '= π^{2}/6'],
    },
    defaultPhysics: { gravity: 9.81, friction: 0.26, restitution: 0.12 },
    domain: [-7.4, 7.4],
    startY: 2.6,
    goalY: 0.9,
    initialSpeed: 3.8,
    segmentCount: 3,
    allowedKinds: ['line', 'sin', 'cos', 'gap'],
    initialSegments: [{ kind: 'line' }, { kind: 'cos' }, { kind: 'sin' }],
    collectibles: [
      [-3.8, 1.5],
      [0.6, 3.2],
      [4.8, 1.6],
    ],
    obstacles: [
      { kind: 'column', x: -3.8, y: 2.9 },
      { kind: 'broken-wall', x: 0.6, y: 2.1 },
      { kind: 'guillotine', x: 4.8, y: 3.2 },
    ],
  },
  {
    id: 'fractal-2',
    number: 4,
    worldId: 'fractal-jungle',
    name: 'El paso de Weierstrass',
    goalSymbol: 'z² + c',
    equation: {
      name: 'Conjunto de Mandelbrot',
      use: 'Repetir una regla sencilla también genera montañas y nubes en el cine.',
      parts: ['z_{n+1}', '= z_{n}^{2}', '+ c'],
    },
    defaultPhysics: { gravity: 9.81, friction: 0.24, restitution: 0.1 },
    domain: [-7.8, 7.8],
    startY: 2.9,
    goalY: 0.3,
    initialSpeed: 3.9,
    segmentCount: 3,
    allowedKinds: ['line', 'sin', 'cos', 'gap'],
    initialSegments: [{ kind: 'sin' }, { kind: 'line' }, { kind: 'cos' }],
    collectibles: [
      [-4.2, 3.7],
      [0.0, 1.5],
      [4.4, 2.5],
    ],
    obstacles: [
      { kind: 'broken-wall', x: -4.2, y: 2.6 },
      { kind: 'column', x: 0, y: 2.9 },
      { kind: 'sawblade', x: 4.4, y: 0.5 },
    ],
  },

  // Mundo 3: resina en las crestas y sierras que se mueven
  {
    id: 'gravity-1',
    number: 5,
    worldId: 'gravity-chamber',
    name: 'El valle parabólico',
    goalSymbol: '½ g t²',
    equation: {
      name: 'Gravitación universal',
      use: 'Con ella se calcula la ruta de satélites y sondas.',
      parts: ['F = G', 'm_{1}m_{2}', '/ r^{2}'],
    },
    defaultPhysics: { gravity: 11.2, friction: 0.14, restitution: 0.12 },
    domain: [-8.0, 8.0],
    startY: 3.7,
    goalY: 0.8,
    initialSpeed: 4.1,
    segmentCount: 3,
    allowedKinds: ['line', 'sin', 'cos', 'parabola', 'gap'],
    initialSegments: [
      { kind: 'line' },
      { kind: 'parabola' },
      { kind: 'parabola' },
    ],
    collectibles: [
      [-3.6, 1.5],
      [2.2, 2.6],
      [5.8, 1.7],
    ],
    obstacles: [
      { kind: 'column', x: -3.6, y: 2.9 },
      { kind: 'broken-wall', x: 2.2, y: 1.6 },
      { kind: 'sawblade', x: 2.9, y: 5.1 },
    ],
    zones: [{ kind: 'sticky', xStart: 0.4, xEnd: 4.4 }],
  },
  {
    id: 'gravity-2',
    number: 6,
    worldId: 'gravity-chamber',
    name: 'La honda orbital',
    goalSymbol: 'F = m·g',
    equation: {
      name: 'Equivalencia masa-energía',
      use: 'El Sol brilla porque cada segundo convierte en luz cuatro millones de toneladas de su masa.',
      parts: ['E', '= m', 'c^{2}'],
    },
    defaultPhysics: { gravity: 11.8, friction: 0.1, restitution: 0.1 },
    domain: [-8.2, 8.2],
    startY: 3.5,
    goalY: 1.7,
    initialSpeed: 4.5,
    segmentCount: 3,
    allowedKinds: ['line', 'sin', 'cos', 'parabola', 'gap'],
    initialSegments: [{ kind: 'parabola' }, { kind: 'line' }, { kind: 'sin' }],
    collectibles: [
      [-3.8, 1.5],
      [0.4, 2.7],
      [4.8, 1.4],
    ],
    obstacles: [
      { kind: 'column', x: -3.8, y: 2.9 },
      { kind: 'broken-wall', x: 0.4, y: 1.6 },
      { kind: 'sawblade', x: 4.8, y: 4.0, travel: 1.0 },
    ],
    zones: [{ kind: 'sticky', xStart: -1.2, xEnd: 2 }],
  },

  // Mundo 4: la meta queda más alta de lo que da el tiro
  {
    id: 'infinite-1',
    number: 7,
    worldId: 'infinite-bridge',
    name: 'El vuelo asintótico',
    goalSymbol: 'lim x→∞',
    equation: {
      name: 'Número de Euler',
      use: 'Un euro al 100 % anual, con intereses a cada instante, acaba el año en e euros.',
      parts: ['lim_{n→∞}', '(1 + 1/n)^{n}', '= e'],
    },
    defaultPhysics: { gravity: 9.81, friction: 0.2, restitution: 0.1 },
    domain: [-9.2, 9.2],
    startY: 0.6,
    goalY: 5.0,
    initialSpeed: 4.2,
    segmentCount: 4,
    allowedKinds: ['line', 'sin', 'cos', 'parabola', 'tanh', 'gap'],
    initialSegments: [
      { kind: 'line' },
      { kind: 'tanh' },
      { kind: 'sin' },
      { kind: 'tanh' },
    ],
    collectibles: [
      [-5.0, 0.4],
      [0.4, 4.0],
      [5.4, 4.9],
    ],
    obstacles: [
      { kind: 'column', x: -5, y: 1.9 },
      { kind: 'broken-wall', x: 0.4, y: 2.5 },
      { kind: 'column', x: 5.4, y: 6.4 },
    ],
    zones: [{ kind: 'boost', xStart: -3.8, xEnd: 0 }],
    isGravityLocked: true,
  },
  {
    id: 'infinite-2',
    number: 8,
    worldId: 'infinite-bridge',
    name: 'El horizonte del sinc',
    goalSymbol: 'sin(x)/x',
    equation: {
      name: 'Integral de Dirichlet',
      use: 'La curva sin(x)/x reconstruye el sonido de un archivo digital.',
      parts: ['∫_{−∞}^{∞}', 'sin(x)/x dx', '= π'],
    },
    defaultPhysics: { gravity: 9.81, friction: 0.18, restitution: 0.1 },
    domain: [-9.4, 9.4],
    startY: 1.6,
    goalY: 5.6,
    initialSpeed: 4.4,
    segmentCount: 4,
    allowedKinds: ['line', 'sin', 'cos', 'parabola', 'tanh', 'gap'],
    initialSegments: [
      { kind: 'sin' },
      { kind: 'sin' },
      { kind: 'parabola' },
      { kind: 'tanh' },
    ],
    collectibles: [
      [-5.8, 2.7],
      [-2.0, 0.9],
      [4.4, 5.3],
    ],
    obstacles: [
      { kind: 'broken-wall', x: -5.8, y: 1.6 },
      { kind: 'column', x: -2, y: 2.3 },
      { kind: 'broken-wall', x: 4.4, y: 4.0 },
      { kind: 'sawblade', x: 7.4, y: 8.2, travel: 0.8 },
    ],
    zones: [{ kind: 'boost', xStart: -0.4, xEnd: 2.8 }],
    isGravityLocked: true,
  },

  // Mundo 5: todo junto
  {
    id: 'chaos-1',
    number: 9,
    worldId: 'chaos-ruins',
    name: 'El valle del atractor',
    goalSymbol: 'dx/dt',
    equation: {
      name: 'Atractor de Lorenz',
      use: 'Explica por qué el tiempo no se puede prever a muchas semanas vista.',
      parts: ['ẋ =', 'σ', '(y − x)'],
    },
    defaultPhysics: { gravity: 10.4, friction: 0.16, restitution: 0.1 },
    domain: [-10.5, 10.5],
    startY: 4.2,
    goalY: 3.6,
    initialSpeed: 4.6,
    segmentCount: 4,
    allowedKinds: ['line', 'sin', 'cos', 'parabola', 'tanh', 'gap', 'custom'],
    initialSegments: [
      { kind: 'line' },
      { kind: 'parabola' },
      { kind: 'tanh' },
      { kind: 'sin' },
    ],
    collectibles: [
      [-5.6, 1.0],
      [0.2, 3.3],
      [6.4, 2.5],
    ],
    obstacles: [
      { kind: 'column', x: -5.6, y: 2.7 },
      { kind: 'broken-wall', x: 0.2, y: 2.0 },
      { kind: 'sawblade', x: 0.9, y: 5.6 },
      { kind: 'guillotine', x: 6.4, y: 4.3 },
    ],
    zones: [
      { kind: 'sticky', xStart: -1.6, xEnd: 2.4 },
      { kind: 'boost', xStart: 7.0, xEnd: 9.6 },
    ],
    isGravityLocked: true,
  },
  {
    id: 'chaos-2',
    number: 10,
    worldId: 'chaos-ruins',
    name: 'El gran círculo final',
    goalSymbol: '∮ f(x)dx',
    equation: {
      name: 'Identidad de Euler',
      use: 'Una onda más ella misma girada media vuelta da cero: así cancelan el ruido tus auriculares.',
      parts: ['e^{iπ}', '+ 1', '= 0'],
    },
    defaultPhysics: { gravity: 10.6, friction: 0.14, restitution: 0.1 },
    domain: [-10.8, 10.8],
    startY: 0.4,
    goalY: 6.6,
    initialSpeed: 4.9,
    segmentCount: 4,
    allowedKinds: ['line', 'sin', 'cos', 'parabola', 'tanh', 'gap', 'custom'],
    initialSegments: [
      { kind: 'cos' },
      { kind: 'sin' },
      { kind: 'tanh' },
      { kind: 'parabola' },
    ],
    collectibles: [
      [-7.0, 2.1],
      [-2.6, 0.2],
      [3.4, 4.6],
    ],
    obstacles: [
      { kind: 'broken-wall', x: -7, y: 1.0 },
      { kind: 'sawblade', x: -2.6, y: 2.8, travel: 0.8 },
      { kind: 'broken-wall', x: 3.4, y: 3.4 },
      { kind: 'sawblade', x: 4.0, y: 7.2 },
      { kind: 'column', x: 8.6, y: 9.0 },
    ],
    zones: [
      { kind: 'boost', xStart: -1.6, xEnd: 1.4 },
      { kind: 'sticky', xStart: 2.4, xEnd: 4.8 },
      { kind: 'boost', xStart: 5.6, xEnd: 8 },
    ],
    isGravityLocked: true,
  },
];

export function getLevelByIndex(index: number): LevelDef {
  const safe = clamp(index, 0, LEVELS.length - 1);
  return LEVELS[safe]!;
}
