import { describe, expect, it } from 'vitest';
import { LEVELS, type LevelDef } from '../core/levels';
import { allowedKinds } from '../core/pieces';
import { SEGMENT_META, type SegmentDef } from '../core/piecewise';
import { buildBridge } from './buildBridge';
import { simulateRun, type Shot } from './simulateRun';
import { SOLUTIONS } from './solutions';

const levels = LEVELS.map((level) => [level.id, level] as const);

/** Siempre los mismos números: un fallo se puede repetir. */
function createRandom(seed: number) {
  let state = seed;
  return (min: number, max: number) => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return min + (state / 4294967296) * (max - min);
  };
}

/** Reparte al azar las piezas de la fase, con formas y alturas al azar. */
function randomBridge(
  level: LevelDef,
  random: (min: number, max: number) => number
): Partial<SegmentDef>[] {
  // Libre y hueco no: ni se escriben solos ni ayudan
  const bag = allowedKinds(level.pieces)
    .filter((kind) => kind !== 'custom' && kind !== 'gap')
    .flatMap((kind) => Array.from({ length: level.pieces[kind]! }, () => kind));
  const lowest = Math.min(level.startY, level.goalY) - 1.5;
  const highest = Math.max(level.startY, level.goalY) + 1;
  return Array.from({ length: level.segmentCount }, () => {
    const [kind] = bag.splice(Math.floor(random(0, bag.length)), 1);
    const shape = Object.fromEntries(
      SEGMENT_META[kind!].sliders.map(({ key, min, max }) => [
        key,
        random(min, max),
      ])
    );
    return { kind: kind!, ...shape, y0: random(lowest, highest) };
  });
}

describe('levels', () => {
  it.each(levels)('%s can be won with every relic', async (id, level) => {
    const { segments, shot } = SOLUTIONS[id]!;
    expect(segments).toHaveLength(level.segmentCount);
    for (const { kind } of segments) {
      const used = segments.filter((seg) => seg.kind === kind).length;
      expect(used).toBeLessThanOrEqual(level.pieces[kind] ?? 0);
    }
    const run = await simulateRun(level, buildBridge(level, segments), shot);
    expect(run.outcome).toBe('won');
    expect(run.relics).not.toContain(false);
  });

  it.each(levels)(
    '%s forgives a slightly different shot',
    async (id, level) => {
      const { segments, shot } = SOLUTIONS[id]!;
      const bridge = buildBridge(level, segments);
      const nearby: Partial<Shot>[] = [
        { speed: shot.speed + 0.2 },
        { speed: shot.speed - 0.2 },
        { angle: shot.angle + 0.03 },
        { angle: shot.angle - 0.03 },
      ];
      for (const change of nearby) {
        const run = await simulateRun(level, bridge, { ...shot, ...change });
        expect(run.outcome).toBe('won');
      }
    }
  );

  it.each(levels)(
    '%s cannot be won with a single straight line',
    async (_, level) => {
      const [xMin, xMax] = level.domain;
      const width = (xMax - xMin) / level.segmentCount;
      const hasWeight = level.number >= 5 && !level.isGravityLocked;
      const gravities = hasWeight ? [undefined, 3, 20] : [undefined];
      for (const drop of [0.1, 0.9]) {
        for (const end of [0, 0.8, 1.8]) {
          const startY = level.startY - drop;
          const a = (level.goalY + end - startY) / (xMax - xMin);
          const segments = Array.from(
            { length: level.segmentCount },
            (_, i) => ({
              kind: 'line' as const,
              a,
              y0: startY + a * width * i,
            })
          );
          const bridge = buildBridge(level, segments);
          for (const speed of [4, 6.5, 9]) {
            for (const gravity of gravities) {
              const run = await simulateRun(level, bridge, {
                speed,
                angle: 0,
                physics: gravity ? { gravity } : {},
              });
              expect(run.outcome).toBe('failed');
            }
          }
        }
      }
    },
    30_000
  );

  it.each(levels.slice(4))(
    '%s is not won by chance',
    async (_, level) => {
      const random = createRandom(level.number);
      let wins = 0;
      for (let i = 0; i < 100; i++) {
        const run = await simulateRun(
          level,
          buildBridge(level, randomBridge(level, random)),
          {
            speed: random(3, 9),
            angle: random(-0.15, 0.15),
            trapTime: random(0, 3),
          }
        );
        if (run.outcome === 'won') wins++;
      }
      expect(wins).toBeLessThan(1);
    },
    60_000
  );

  it('gives the same result for the same shot', async () => {
    const level = LEVELS[9]!;
    const { segments, shot } = SOLUTIONS[level.id]!;
    const bridge = buildBridge(level, segments);
    const first = await simulateRun(level, bridge, shot);
    expect(await simulateRun(level, bridge, shot)).toEqual(first);
  });
});
