import { describe, expect, it } from 'vitest';
import {
  gravityToWeightDrop,
  launchToPull,
  launchVelocity,
  MAX_LAUNCH_ANGLE,
  pullToLaunch,
  weightDropToGravity,
} from './physicsControls';

describe('physicsControls', () => {
  it('cancels the slingshot when released near Möbius or pulled forward', () => {
    expect(pullToLaunch(-0.1, 0)).toBeNull();
    expect(pullToLaunch(0.5, 0)).toBeNull();
  });

  it('maps backwards pull to speed and clamps launch angle to ±20 degrees', () => {
    const straight = pullToLaunch(-1.5, 0);
    expect(straight).not.toBeNull();
    expect(straight!.angle).toBe(0);
    expect(straight!.speed).toBeGreaterThan(4);

    const steepUp = pullToLaunch(-1.0, -2.0);
    expect(steepUp!.angle).toBeCloseTo(MAX_LAUNCH_ANGLE, 2);

    const steepDown = pullToLaunch(-1.0, 2.0);
    expect(steepDown!.angle).toBeCloseTo(-MAX_LAUNCH_ANGLE, 2);
  });

  it('round-trips last shot pull mark and computes launch velocity', () => {
    const pull = launchToPull(5.0, 0.2);
    const back = pullToLaunch(pull.dx, pull.dy);
    expect(back!.speed).toBeCloseTo(5.0, 1);
    expect(back!.angle).toBeCloseTo(0.2, 2);

    const [vx, vy] = launchVelocity(3.2, 0);
    expect(vx).toBeCloseTo(4.6, 2);
    expect(vy).toBeCloseTo(0.25, 2);
  });

  it('round-trips gravity and hanging weight drop', () => {
    const drop = gravityToWeightDrop(9.8);
    expect(weightDropToGravity(drop)).toBeCloseTo(9.8, 1);
    expect(weightDropToGravity(0)).toBe(2.0);
    expect(weightDropToGravity(10)).toBe(20.0);
  });
});
