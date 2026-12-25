import { getGoalX, getLaunchX } from './launchPad';
import type { LevelDef } from './levels';

/** Paso fijo de la física. El cronómetro cuenta pasos, no fotogramas. */
export const PHYSICS_STEP = 1 / 60;

const FALL_Y = -9.5;
/** Lo que puede alejarse Möbius de la salida o de la meta. */
const OUT_MARGIN = 5.5;
const STUCK_SPEED = 0.08;
const STUCK_SECONDS = 1.2;
/** Sin salir de este radio, el orbe tiembla contra algo pero no avanza. */
const JAM_RADIUS = 0.3;
const JAM_SECONDS = 3;

export interface RunClock {
  time: number;
  /** Tiempo que lleva parado. */
  stuck: number;
  /** Último sitio del que se alejó, y cuándo llegó a él. */
  anchor: { x: number; y: number; time: number };
}

export function createRunClock(): RunClock {
  return { time: 0, stuck: 0, anchor: { x: Infinity, y: Infinity, time: 0 } };
}

export interface BallState {
  x: number;
  y: number;
  speed: number;
}

export type RunOutcome = 'running' | 'won' | 'failed';

function isAtGoal(level: LevelDef, x: number, y: number): boolean {
  const goalX = getGoalX(level);
  return (
    x >= goalX - 1.1 &&
    x <= goalX + 2.2 &&
    y >= level.goalY - 0.5 &&
    y <= level.goalY + 3
  );
}

function isOut(level: LevelDef, x: number, y: number): boolean {
  return (
    y < FALL_Y ||
    x > getGoalX(level) + OUT_MARGIN ||
    x < getLaunchX(level) - OUT_MARGIN
  );
}

/** Reglas de la partida tras un paso de física. Modifica `clock`. */
export function advanceRun(
  clock: RunClock,
  level: LevelDef,
  { x, y, speed }: BallState
): RunOutcome {
  clock.time += PHYSICS_STEP;
  if (isAtGoal(level, x, y)) return 'won';
  if (isOut(level, x, y)) return 'failed';
  clock.stuck = speed < STUCK_SPEED ? clock.stuck + PHYSICS_STEP : 0;
  const { anchor, time } = clock;
  // La velocidad no basta: una zona de impulso lo mantiene temblando
  if (Math.hypot(x - anchor.x, y - anchor.y) > JAM_RADIUS) {
    clock.anchor = { x, y, time };
  }
  const isJammed = time - clock.anchor.time >= JAM_SECONDS;
  return isJammed || clock.stuck >= STUCK_SECONDS ? 'failed' : 'running';
}
