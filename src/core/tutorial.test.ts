import { describe, expect, it } from 'vitest';
import { getLevelByIndex } from './levels';
import { createSegmentsForLevel, type SegmentDef } from './piecewise';
import {
  ALL_LESSONS,
  BASIC_LESSONS,
  currentLesson,
  lessonTarget,
  practicedLessons,
  type LessonId,
  type TutorialContext,
} from './tutorial';

const segmentsOf = (index: number): SegmentDef[] => {
  const level = getLevelByIndex(index);
  return createSegmentsForLevel(
    level.domain,
    level.segmentCount,
    level.startY,
    level.initialSegments
  );
};

const lessonAt = (
  levelNumber: number,
  seen: LessonId[],
  attempts = 0,
  features: Partial<TutorialContext> = {}
) =>
  currentLesson(seen, {
    levelNumber,
    attempts,
    segments: segmentsOf(levelNumber - 1),
    selectedIndex: 0,
    zones: [],
    isGravityLocked: false,
    ...features,
  });

const edited = (index: number, change: Partial<SegmentDef>) => {
  const before = segmentsOf(0);
  const after = before.map((seg, i) =>
    i === index ? { ...seg, ...change } : seg
  );
  return { before, after };
};

describe('tutorial', () => {
  it('teaches height, shape and launch in order on level 1, then stops', () => {
    expect(lessonAt(1, [])).toBe('height');
    expect(lessonAt(1, ['height'])).toBe('shape');
    expect(lessonAt(1, ['height', 'shape'])).toBe('launch');
    expect(lessonAt(1, BASIC_LESSONS)).toBeNull();
  });

  it('offers retry only after a shot, and the other hints from their level', () => {
    expect(lessonAt(1, BASIC_LESSONS, 1)).toBe('retry');
    const seen: LessonId[] = [...BASIC_LESSONS, 'retry'];
    expect(lessonAt(2, seen)).toBe('shift');
    seen.push('shift');
    expect(lessonAt(2, seen)).toBe('edge');
    expect(lessonAt(2, [...seen, 'edge'])).toBe('camera');
    expect(lessonAt(2, [...seen, 'edge', 'camera'])).toBeNull();
    const beforePhysics = ALL_LESSONS.filter(
      (id) => id !== 'gravity' && id !== 'bounce'
    );
    expect(lessonAt(4, beforePhysics)).toBeNull();
    expect(lessonAt(5, beforePhysics)).toBe('gravity');
  });

  it('explains zones and counted pieces where they first appear', () => {
    expect(lessonAt(3, BASIC_LESSONS)).toBe('pieces');
    const seen: LessonId[] = [...BASIC_LESSONS, 'pieces'];
    expect(lessonAt(5, seen, 0, { zones: ['sticky'] })).toBe('sticky');
    expect(lessonAt(7, seen, 0, { zones: ['boost'] })).toBe('boost');
    const untilGravity = ALL_LESSONS.filter(
      (id) => id !== 'gravity' && id !== 'bounce'
    );
    expect(lessonAt(7, untilGravity, 0, { isGravityLocked: true })).toBe(
      'bounce'
    );
  });

  it('teaches shape on a curve and skips lessons without a segment for them', () => {
    expect(lessonTarget('shape', segmentsOf(0), 0)).toBe(1);
    const lines = segmentsOf(0).map((seg) => ({
      ...seg,
      kind: 'line' as const,
    }));
    expect(lessonTarget('shape', lines, 0)).toBe(0);
    expect(lessonTarget('second', lines, 0)).toBeNull();
  });

  it('recognises what was practiced, telling apart a change of function', () => {
    const check = (
      change: Partial<SegmentDef>,
      field: string | null = null
    ) => {
      const { before, after } = edited(1, change);
      return practicedLessons(before, after, field);
    };
    expect(check({ y0: 3 })).toEqual(['height']);
    expect(check({ a: 2 })).toEqual(['shape']);
    expect(check({ b: 2 })).toEqual(['second']);
    expect(check({ x0: 1 })).toEqual(['shift']);
    expect(check({ xEnd: 4 })).toEqual(['edge']);
    expect(check({ xEnd: 4 }, 'range')).toEqual(['width']);
    expect(check({ xStart: 1, xEnd: 4 })).toEqual(['width']);
    expect(check({ kind: 'cos', a: 2, b: 2 })).toEqual(['kind']);
  });
});
