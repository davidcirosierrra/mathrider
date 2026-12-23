import { describe, expect, it } from 'vitest';
import { getGoalX } from './launchPad';
import { getLevelByIndex } from './levels';
import { advanceRun, PHYSICS_STEP } from './run';

const level = getLevelByIndex(0);
const newClock = () => ({ time: 0, stuck: 0 });

describe('run rules', () => {
  it('counts physics steps, whatever the frame rate', () => {
    const clock = newClock();
    for (let i = 0; i < 120; i++)
      advanceRun(clock, level, { x: 0, y: 1, speed: 3 });
    expect(clock.time).toBeCloseTo(120 * PHYSICS_STEP, 6);
  });

  it('wins at the goal and fails when falling', () => {
    const goal = { x: getGoalX(level), y: level.goalY + 0.6, speed: 2 };
    expect(advanceRun(newClock(), level, goal)).toBe('won');
    expect(advanceRun(newClock(), level, { x: 0, y: -10, speed: 9 })).toBe(
      'failed'
    );
  });

  it('fails after standing still, unless it moves again', () => {
    const clock = newClock();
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
});
