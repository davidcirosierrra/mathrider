import { describe, expect, it } from 'vitest';
import { LEVELS } from './levels';
import { createSegmentsForLevel } from './piecewise';
import {
  findPendingLevel,
  mergeRecord,
  parseProgress,
  scoreRun,
} from './progress';

describe('progress', () => {
  it('counts relics in the score', () => {
    expect(scoreRun(5, 3)).toBe(2250);
    expect(scoreRun(20, 0)).toBe(1000);
  });

  it('keeps the best of each value, and the bridge of the best score', () => {
    const first = { time: 5, stars: 1, score: 1500, bridge: [] };
    const bridge = createSegmentsForLevel([-5, 5], 2, 2);
    const slowerButFull = { time: 8, stars: 3, score: 2100, bridge };
    const best = { time: 5, stars: 3, score: 2100, bridge };
    expect(mergeRecord(first, slowerButFull)).toEqual(best);
    expect(mergeRecord(best, first)).toEqual(best);
  });

  it('reads back a saved bridge, whole or not at all', () => {
    const bridge = createSegmentsForLevel([-5, 5], 2, 2);
    const record = { time: 5, stars: 3, score: 2100, bridge };
    const saved: unknown = JSON.parse(JSON.stringify({ ok: record }));
    expect(parseProgress(saved)).toEqual({ ok: record });
    const broken = { ...record, bridge: [bridge[0], { kind: 'nada' }] };
    expect(parseProgress({ ok: broken })).toEqual({
      ok: { ...record, bridge: [] },
    });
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
    ).toEqual({ ok: { time: 1, stars: 1, score: 1, bridge: [] } });
  });
});

describe('findPendingLevel', () => {
  const record = { time: 5, stars: 1, score: 1000, bridge: [] };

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
