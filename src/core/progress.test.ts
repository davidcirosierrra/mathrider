import { describe, expect, it } from 'vitest';
import { LEVELS } from './levels';
import {
  findPendingLevel,
  getTotalScore,
  mergeRecord,
  migrateProgressV1,
  parseProgress,
  scoreRun,
} from './progress';

describe('progress', () => {
  it('counts relics in the score', () => {
    expect(scoreRun(5, 3)).toBe(2250);
    expect(scoreRun(20, 0)).toBe(1000);
  });

  it('keeps the best of each value across runs', () => {
    const first = { time: 5, stars: 1, score: 1500 };
    const slowerButFull = { time: 8, stars: 3, score: 2100 };
    expect(mergeRecord(first, slowerButFull)).toEqual({
      time: 5,
      stars: 3,
      score: 2100,
    });
  });

  it('migrates v1 without losing times or completed levels', () => {
    const progress = migrateProgressV1(
      {
        bestRecords: { 'sine-1': 5, 'sine-2': 7, 'fractal-1': 9 },
        completedLevels: { 'sine-1': true, 'sine-2': true, 'fractal-1': true },
        bestStars: { 'sine-1': 3, 'sine-2': 2 },
      },
      LEVELS
    );
    expect(progress).toEqual({
      'sine-1': { time: 5, stars: 3, score: 2250 },
      'sine-2': { time: 7, stars: 2, score: 1650 },
      'fractal-1': { time: 9, stars: 1, score: 1300 },
    });
    expect(getTotalScore(progress)).toBe(5200);
  });

  it('ignores corrupt data', () => {
    expect(parseProgress(null)).toEqual({});
    expect(parseProgress([1, 2])).toEqual({});
    expect(
      parseProgress({
        ok: { time: 1, stars: 1, score: 1 },
        bad: { time: 'x', stars: 1, score: 1 },
        nan: null,
      })
    ).toEqual({ ok: { time: 1, stars: 1, score: 1 } });
    expect(migrateProgressV1('roto', LEVELS)).toEqual({});
  });
});

describe('findPendingLevel', () => {
  const record = { time: 5, stars: 1, score: 1000 };

  it('returns the first level not beaten yet', () => {
    const [first, second] = LEVELS;
    expect(findPendingLevel({}, LEVELS)).toBe(0);
    expect(
      findPendingLevel({ [first!.id]: record, [second!.id]: record }, LEVELS)
    ).toBe(2);
  });

  it('returns nothing when every level is beaten', () => {
    const all = Object.fromEntries(LEVELS.map(({ id }) => [id, record]));
    expect(findPendingLevel(all, LEVELS)).toBeUndefined();
  });
});
