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
    const launch = { speed: 6, angle: -0.1, gravity: 9.8, restitution: 0 };
    const first = {
      time: 5,
      stars: 1,
      score: 1500,
      bridge: [],
      launch: { speed: 3, angle: 0, gravity: 9.8, restitution: 0.1 },
    };
    const bridge = createSegmentsForLevel([-5, 5], 2, 2);
    const slowerButFull = { time: 8, stars: 3, score: 2100, bridge, launch };
    const best = { time: 5, stars: 3, score: 2100, bridge, launch };
    expect(mergeRecord(first, slowerButFull)).toEqual(best);
    expect(mergeRecord(best, first)).toEqual(best);
  });

  it('fills in the shot of older records along with its bridge', () => {
    const bridge = createSegmentsForLevel([-5, 5], 2, 2);
    const old = parseProgress({ ok: { time: 4, stars: 3, score: 2300 } }).ok!;
    expect(old.launch).toBeUndefined();
    const launch = { speed: 6, angle: -0.1, gravity: 9.8, restitution: 0 };
    const run = { time: 6, stars: 1, score: 1400, bridge, launch };
    expect(mergeRecord(old, run)).toEqual({
      time: 4,
      stars: 3,
      score: 2300,
      bridge,
      launch,
    });
    expect(parseProgress({ ok: run })).toEqual({ ok: run });
    expect(
      parseProgress({ ok: { ...run, launch: { speed: 6, angle: 0 } } }).ok!
        .launch
    ).toBeUndefined();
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
