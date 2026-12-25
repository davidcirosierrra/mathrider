import { describe, expect, it } from 'vitest';
import { getGoalX } from './launchPad';
import { getLevelByIndex } from './levels';
import { advanceRun, createRunClock, PHYSICS_STEP } from './run';

const level = getLevelByIndex(0);

describe('run rules', () => {
  it('counts physics steps, whatever the frame rate', () => {
    const clock = createRunClock();
    for (let i = 0; i < 120; i++)
      advanceRun(clock, level, { x: 0, y: 1, speed: 3 });
    expect(clock.time).toBeCloseTo(120 * PHYSICS_STEP, 6);
  });

  it('wins at the goal and fails when falling', () => {
    const goal = { x: getGoalX(level), y: level.goalY + 0.6, speed: 2 };
    expect(advanceRun(createRunClock(), level, goal)).toBe('won');
    expect(
      advanceRun(createRunClock(), level, { x: 0, y: -10, speed: 9 })
    ).toBe('failed');
  });

  it('fails after standing still, unless it moves again', () => {
    const clock = createRunClock();
    const still = { x: 0, y: 1, speed: 0 };
    for (let i = 0; i < 60; i++) {
      expect(advanceRun(clock, level, still)).toBe('running');
    }
    advanceRun(clock, level, { ...still, speed: 1 });
    expect(clock.stuck).toBe(0);
    const outcomes = Array.from({ length: 80 }, () =>
      advanceRun(clock, level, still)
    );
    expect(outcomes).toContain('failed');
  });

  it('fails when it only shakes in place, but not when it moves slowly', () => {
    const play = (toX: (i: number) => number) => {
      const clock = createRunClock();
      return Array.from({ length: 5 / PHYSICS_STEP }, (_, i) =>
        advanceRun(clock, level, { x: toX(i), y: 1, speed: 0.5 })
      );
    };
    const shaking = play((i) => (i % 2) * 0.05);
    expect(shaking.slice(0, 120)).not.toContain('failed');
    expect(shaking).toContain('failed');
    expect(play((i) => -2 + i * PHYSICS_STEP * 0.3)).not.toContain('failed');
  });
});
