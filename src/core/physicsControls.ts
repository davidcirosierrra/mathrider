export const MAX_LAUNCH_ANGLE = (20 * Math.PI) / 180;
export const MIN_SPEED = 1.0;
export const MAX_SPEED = 9.0;
export const MIN_GRAVITY = 2.0;
export const MAX_GRAVITY = 20.0;
export const MAX_PULL_DIST = 2.6;
export const CANCEL_PULL_DIST = 0.28;
export const WEIGHT_MIN_DROP = 0.65;
export const WEIGHT_MAX_DROP = 2.55;

export interface LaunchSpec {
  speed: number;
  angle: number;
}

export function clampLaunchAngle(angle: number): number {
  return Math.max(-MAX_LAUNCH_ANGLE, Math.min(MAX_LAUNCH_ANGLE, angle));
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

/** Inverse of pullToLaunch, used to show the ghost mark of the last shot. */
export function launchToPull(speed: number, angle: number): { dx: number; dy: number } {
  const t = Math.max(0, Math.min(1, (speed - MIN_SPEED) / (MAX_SPEED - MIN_SPEED)));
  const dist = CANCEL_PULL_DIST + t * (MAX_PULL_DIST - CANCEL_PULL_DIST);
  const clamped = clampLaunchAngle(angle);
  return {
    dx: -Math.cos(clamped) * dist,
    dy: -Math.sin(clamped) * dist,
  };
}

export function launchVelocity(
  initialSpeed: number,
  launchAngle: number
): [number, number, number] {
  const v = initialSpeed + 1.4;
  const angle = clampLaunchAngle(launchAngle);
  if (Math.abs(angle) < 0.01) {
    return [v, 0.25, 0];
  }
  return [Math.cos(angle) * v, Math.sin(angle) * v, 0];
}

export function gravityToWeightDrop(gravity: number): number {
  const t = Math.max(0, Math.min(1, (gravity - MIN_GRAVITY) / (MAX_GRAVITY - MIN_GRAVITY)));
  return WEIGHT_MIN_DROP + t * (WEIGHT_MAX_DROP - WEIGHT_MIN_DROP);
}

export function weightDropToGravity(drop: number): number {
  const t = Math.max(0, Math.min(1, (drop - WEIGHT_MIN_DROP) / (WEIGHT_MAX_DROP - WEIGHT_MIN_DROP)));
  return +(MIN_GRAVITY + t * (MAX_GRAVITY - MIN_GRAVITY)).toFixed(1);
}
