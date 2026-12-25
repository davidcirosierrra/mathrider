import { clamp } from './math';
export const MAX_LAUNCH_ANGLE = (20 * Math.PI) / 180;
export const MIN_SPEED = 1.0;
export const MAX_SPEED = 9.0;
export const MIN_GRAVITY = 2.0;
export const MAX_GRAVITY = 20.0;
export const MAX_PULL_DIST = 2.6;
const CANCEL_PULL_DIST = 0.28;
const WEIGHT_MIN_DROP = 0.65;
const WEIGHT_MAX_DROP = 2.55;

/** Empujón fijo de la salida, que se suma a la fuerza del tiro. */
export const LAUNCH_BOOST = 1.4;

export interface LaunchSpec {
  /** Fuerza del tiro; la velocidad real suma LAUNCH_BOOST. */
  speed: number;
  angle: number;
}

/** Todo lo que decide un tiro, además del puente. */
export interface RunPhysics extends LaunchSpec {
  gravity: number;
  restitution: number;
}

function clampLaunchAngle(angle: number): number {
  return clamp(angle, -MAX_LAUNCH_ANGLE, MAX_LAUNCH_ANGLE);
}

/** Converts a world-space pull offset (dx < 0 is backwards) into speed & angle, or null if cancelled. */
export function pullToLaunch(dx: number, dy: number): LaunchSpec | null {
  if (dx >= -CANCEL_PULL_DIST) return null;
  const dist = Math.min(MAX_PULL_DIST, Math.hypot(dx, dy));
  if (dist < CANCEL_PULL_DIST) return null;
  const t = (dist - CANCEL_PULL_DIST) / (MAX_PULL_DIST - CANCEL_PULL_DIST);
  const speed = +(MIN_SPEED + t * (MAX_SPEED - MIN_SPEED)).toFixed(1);
  const angle = +clampLaunchAngle(Math.atan2(-dy, -dx)).toFixed(3);
  return { speed, angle };
}

/** Fuerza de un tiro entre 0 (MIN_SPEED) y 1 (MAX_SPEED). */
function launchPower(speed: number): number {
  return clamp((speed - MIN_SPEED) / (MAX_SPEED - MIN_SPEED), 0, 1);
}

const ARROW_START = 0.2;
const ARROW_SPACING = 0.6;
const MIN_ARROWS = 2;
export const MAX_ARROWS = 7;

export interface LaunchArrow {
  /** Distancia al centro de Möbius en la dirección del tiro. */
  distance: number;
  /** De 0 a 1: la última punta va apareciendo según crece la fuerza. */
  strength: number;
}

/** Fila de puntas que representa la fuerza de un tiro. */
export function launchArrows(speed: number): LaunchArrow[] {
  const count = MIN_ARROWS + launchPower(speed) * (MAX_ARROWS - MIN_ARROWS);
  return Array.from({ length: Math.ceil(count) }, (_, i) => ({
    distance: ARROW_START + i * ARROW_SPACING,
    strength: Math.min(1, count - i),
  }));
}

export function launchVelocity(
  initialSpeed: number,
  launchAngle: number
): [number, number, number] {
  const v = initialSpeed + LAUNCH_BOOST;
  const angle = clampLaunchAngle(launchAngle);
  if (Math.abs(angle) < 0.01) {
    return [v, 0.25, 0];
  }
  return [Math.cos(angle) * v, Math.sin(angle) * v, 0];
}

/** Vector en forma exponencial: `modulus`·e^(`exponent`). */
export interface ExponentialVector {
  modulus: string;
  exponent: string;
}

/** El tiro, con el ángulo en partes de π. */
export function launchVector({ speed, angle }: LaunchSpec): ExponentialVector {
  const turns = clampLaunchAngle(angle) / Math.PI;
  const hundredths = Math.abs(turns).toFixed(2);
  const sign = turns < 0 ? '−' : '';
  return {
    modulus: (speed + LAUNCH_BOOST).toFixed(1),
    exponent: hundredths === '0.00' ? '0i' : `${sign}${hundredths}πi`,
  };
}

/** La gravedad, siempre hacia abajo. */
export function gravityVector(gravity: number): ExponentialVector {
  return { modulus: gravity.toFixed(1), exponent: '−πi/2' };
}

/**
 * El rebote como vector: la velocidad que devuelve un suelo llano al caer a
 * 1 m/s. El puente y Möbius rebotan igual, así que es justo la restitución.
 */
export function bounceVector(restitution: number): ExponentialVector {
  return { modulus: restitution.toFixed(2), exponent: 'πi/2' };
}

/** Fase desde la que se pueden tocar la gravedad y el rebote. */
export const PHYSICS_FROM_LEVEL = 5;

export function hasPhysicsControls(level: { number: number }): boolean {
  return level.number >= PHYSICS_FROM_LEVEL;
}

/** En las fases de altura la pesa no está: con poca gravedad se regalan. */
export function hasGravityControl(level: {
  number: number;
  isGravityLocked?: boolean;
}): boolean {
  return hasPhysicsControls(level) && !level.isGravityLocked;
}

export const MAX_RESTITUTION = 0.95;
/** Altura del bote de Möbius con el rebote al máximo. */
const MAX_BOUNCE = 1.3;

export function restitutionToBounce(restitution: number): number {
  return (restitution / MAX_RESTITUTION) * MAX_BOUNCE;
}

export function bounceToRestitution(height: number): number {
  const t = clamp(height / MAX_BOUNCE, 0, 1);
  return +(t * MAX_RESTITUTION).toFixed(2);
}

/** Altura en el instante `time` de un bote continuo que llega hasta `height`. */
export function bounceAt(
  time: number,
  height: number,
  gravity: number
): number {
  if (height < 0.01) return 0;
  const speed = Math.sqrt(2 * gravity * height);
  const t = time % ((2 * speed) / gravity);
  return speed * t - (gravity * t * t) / 2;
}

export function gravityToWeightDrop(gravity: number): number {
  const t = clamp((gravity - MIN_GRAVITY) / (MAX_GRAVITY - MIN_GRAVITY), 0, 1);
  return WEIGHT_MIN_DROP + t * (WEIGHT_MAX_DROP - WEIGHT_MIN_DROP);
}

export function weightDropToGravity(drop: number): number {
  const t = clamp(
    (drop - WEIGHT_MIN_DROP) / (WEIGHT_MAX_DROP - WEIGHT_MIN_DROP),
    0,
    1
  );
  return +(MIN_GRAVITY + t * (MAX_GRAVITY - MIN_GRAVITY)).toFixed(1);
}
