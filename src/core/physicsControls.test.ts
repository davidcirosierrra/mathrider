import { describe, expect, it } from 'vitest';
import {
  bounceAt,
  bounceToRestitution,
  bounceVector,
  gravityToWeightDrop,
  gravityVector,
  launchArrows,
  launchVector,
  launchVelocity,
  MAX_ARROWS,
  MAX_LAUNCH_ANGLE,
  MAX_SPEED,
  MIN_SPEED,
  pullToLaunch,
  restitutionToBounce,
  weightDropToGravity,
} from './physicsControls';

describe('physicsControls', () => {
  it('cancels the slingshot when released near Möbius or pulled forward', () => {
    expect(pullToLaunch(-0.1, 0)).toBeNull();
    expect(pullToLaunch(0.5, 0)).toBeNull();
  });

  it('writes the shot as a vector in exponential form', () => {
    const at = (angle: number) => launchVector({ speed: 6.2, angle });
    expect(at(0)).toEqual({ modulus: '7.6', exponent: '0i' });
    // Redondeado a cero, tampoco lleva signo
    expect(at(-0.01).exponent).toBe('0i');
    expect(at(0.157).exponent).toBe('0.05πi');
    expect(at(-0.157).exponent).toBe('−0.05πi');
    expect(at(-9).exponent).toBe('−0.11πi');
  });

  it('points gravity down and the bounce up', () => {
    expect(gravityVector(9.81)).toEqual({ modulus: '9.8', exponent: '−πi/2' });
    expect(bounceVector(0.3)).toEqual({ modulus: '0.30', exponent: 'πi/2' });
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

  it('grows the row of arrows smoothly with the launch speed', () => {
    const total = (speed: number) =>
      launchArrows(speed).reduce((sum, arrow) => sum + arrow.strength, 0);
    expect(total(MIN_SPEED)).toBeCloseTo(2, 5);
    expect(total(5)).toBeCloseTo((2 + MAX_ARROWS) / 2, 5);
    expect(total(MAX_SPEED)).toBeCloseTo(MAX_ARROWS, 5);
    expect(launchArrows(MAX_SPEED)).toHaveLength(MAX_ARROWS);
    expect(launchArrows(5).at(-1)!.strength).toBeCloseTo(0.5, 5);
  });

  it('computes launch velocity', () => {
    const [vx, vy] = launchVelocity(3.2, 0);
    expect(vx).toBeCloseTo(4.6, 2);
    expect(vy).toBeCloseTo(0.25, 2);
  });

  it('round-trips the bounce ring and hops faster with more gravity', () => {
    const height = restitutionToBounce(0.6);
    expect(bounceToRestitution(height)).toBeCloseTo(0.6, 2);
    expect(bounceToRestitution(-1)).toBe(0);
    expect(bounceToRestitution(9)).toBe(0.95);

    const apex = (g: number) => Math.sqrt((2 * height) / g);
    expect(bounceAt(apex(9.8), height, 9.8)).toBeCloseTo(height, 5);
    expect(bounceAt(apex(20), height, 20)).toBeCloseTo(height, 5);
    expect(apex(20)).toBeLessThan(apex(9.8));
    expect(bounceAt(3, 0, 9.8)).toBe(0);
  });

  it('round-trips gravity and hanging weight drop', () => {
    const drop = gravityToWeightDrop(9.8);
    expect(weightDropToGravity(drop)).toBeCloseTo(9.8, 1);
    expect(weightDropToGravity(0)).toBe(2.0);
    expect(weightDropToGravity(10)).toBe(20.0);
  });
});
