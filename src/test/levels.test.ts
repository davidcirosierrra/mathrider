import { describe, expect, it } from 'vitest';
import { getBridgeDomain } from '../core/launchPad';
import { LEVELS, type LevelDef } from '../core/levels';
import { createSegmentsForLevel, type SegmentDef } from '../core/piecewise';
import { simulateRun } from './simulateRun';
import { SOLUTIONS } from './solutions';

function buildBridge(
  level: LevelDef,
  segments: Partial<SegmentDef>[]
): SegmentDef[] {
  const [xStart] = getBridgeDomain(level);
  return createSegmentsForLevel(
    level.domain,
    level.segmentCount,
    level.startY,
    segments
  ).map((seg, i) => (i === 0 ? { ...seg, xStart } : seg));
}

describe('levels', () => {
  it.each(LEVELS.map((level) => [level.id, level] as const))(
    '%s can be won with every relic',
    async (id, level) => {
      const { segments, shot } = SOLUTIONS[id]!;
      expect(segments).toHaveLength(level.segmentCount);
      for (const { kind } of segments) {
        expect(level.allowedKinds).toContain(kind);
      }
      const run = await simulateRun(level, buildBridge(level, segments), shot);
      expect(run.outcome).toBe('won');
      expect(run.relics).not.toContain(false);
    }
  );

  it('gives the same result for the same shot', async () => {
    const level = LEVELS[9]!;
    const { segments, shot } = SOLUTIONS[level.id]!;
    const bridge = buildBridge(level, segments);
    const first = await simulateRun(level, bridge, shot);
    expect(await simulateRun(level, bridge, shot)).toEqual(first);
  });

  it('loses when the bridge leads into a trap', async () => {
    const level = LEVELS[1]!;
    const flat = { kind: 'line', a: 0, y0: 0.5 } as const;
    const shot = { speed: 6, angle: 0 };
    const run = await simulateRun(
      level,
      buildBridge(level, [flat, flat]),
      shot
    );
    expect(run.outcome).toBe('failed');
  });
});
