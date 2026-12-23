import { beforeEach, describe, expect, it } from 'vitest';
import { LEVELS, WORLD_ORDER } from '../core/levels';
import { formatRecordTime, useGameStore } from './gameStore';

describe('gameStore', () => {
  beforeEach(() => {
    useGameStore.getState().selectLevel(0);
    useGameStore.setState({
      bestRecords: {},
      completedLevels: {},
      attempts: 0,
      status: 'idle',
    });
  });

  it('covers all 5 worlds with playable levels', () => {
    const worldIds = new Set(LEVELS.map((l) => l.worldId));
    for (const worldId of WORLD_ORDER) {
      expect(worldIds.has(worldId)).toBe(true);
    }
    expect(LEVELS.length).toBeGreaterThanOrEqual(10);
  });

  it('validates equations and prevents starting a run on invalid syntax', () => {
    const store = useGameStore.getState();
    store.setEquation('sin(x +');
    expect(useGameStore.getState().equationError).not.toBeNull();

    store.startRun();
    expect(useGameStore.getState().status).toBe('idle');
    expect(useGameStore.getState().attempts).toBe(0);

    store.setEquation('0.5 * sin(x) + 1');
    expect(useGameStore.getState().equationError).toBeNull();

    store.startRun();
    expect(useGameStore.getState().status).toBe('running');
    expect(useGameStore.getState().attempts).toBe(1);
  });

  it('syncs equation string when sliders change', () => {
    const store = useGameStore.getState();
    store.setParam('amplitude', 1.4);
    expect(useGameStore.getState().amplitude).toBe(1.4);
    expect(useGameStore.getState().equation).toContain('1.4');
    expect(useGameStore.getState().equationError).toBeNull();
  });

  it('tracks timer, win completion, best records, and level progression', () => {
    const store = useGameStore.getState();
    store.startRun();
    store.tickTimer(4.2);
    store.completeLevel();

    const afterWin = useGameStore.getState();
    expect(afterWin.status).toBe('won');
    expect(afterWin.isNewRecord).toBe(true);
    expect(afterWin.completedLevels['sine-1']).toBe(true);
    expect(afterWin.bestRecords['sine-1']).toBeCloseTo(4.2, 2);

    // Slower second run should not overwrite best record
    store.startRun();
    store.completeLevel(6.5);
    expect(useGameStore.getState().isNewRecord).toBe(false);
    expect(useGameStore.getState().bestRecords['sine-1']).toBeCloseTo(4.2, 2);

    // Advance to next level
    store.nextLevel();
    expect(useGameStore.getState().currentLevelIndex).toBe(1);
    expect(useGameStore.getState().status).toBe('idle');
    expect(useGameStore.getState().attempts).toBe(0);
  });

  it('handles run failure and reset cleanly', () => {
    const store = useGameStore.getState();
    store.startRun();
    store.failRun();
    expect(useGameStore.getState().status).toBe('failed');

    store.resetRun();
    expect(useGameStore.getState().status).toBe('idle');
    expect(useGameStore.getState().elapsedTime).toBe(0);
  });

  it('stops a stretched segment at its neighbour without changing the neighbour', () => {
    const store = useGameStore.getState();
    store.setSegmentBounds(1, 'xStart', 1);
    store.setSegmentRange(0, -20, 20);
    const [first, second] = useGameStore.getState().segments;
    expect(first).toMatchObject({ xStart: -6.23, xEnd: 1 });
    expect(second).toMatchObject({ xStart: 1, xEnd: 5.5 });
  });

  it('shifts a curve inside its segment without moving the ends', () => {
    const store = useGameStore.getState();
    const before = store.segments[1]!;
    store.setSegmentOrigin(1, 1.5);
    const after = useGameStore.getState().segments[1]!;
    expect(after).toEqual({ ...before, x0: 1.5 });
    store.setSegmentOrigin(1, 99);
    expect(useGameStore.getState().segments[1]!.x0).toBe(9.5);
  });

  it('remembers the shape of each function when cycling through kinds', () => {
    const store = useGameStore.getState();
    store.setSegmentParam(0, 'a', 0.7);
    store.setSegmentKind(0, 'sin');
    store.setSegmentParam(0, 'a', -2);
    store.setSegmentKind(0, 'line');
    expect(useGameStore.getState().segments[0]).toMatchObject({
      kind: 'line',
      a: 0.7,
    });
    store.setSegmentKind(0, 'sin');
    expect(useGameStore.getState().segments[0]).toMatchObject({
      kind: 'sin',
      a: -2,
    });
  });

  it('undoes a whole gesture as one step and ignores plain taps', () => {
    const store = useGameStore.getState();
    const original = useGameStore.getState().segments;

    store.beginSegmentGesture();
    store.endSegmentGesture();
    expect(useGameStore.getState().segmentHistory).toHaveLength(0);

    store.beginSegmentGesture();
    store.setSegmentParam(0, 'y0', 2.5);
    store.setSegmentParam(0, 'y0', 3);
    store.endSegmentGesture();
    expect(useGameStore.getState().segmentHistory).toHaveLength(1);

    store.undoSegments();
    expect(useGameStore.getState().segments).toBe(original);
    expect(useGameStore.getState().segmentHistory).toHaveLength(0);
  });

  it('formats record times cleanly', () => {
    expect(formatRecordTime(undefined)).toBe('--:--');
    expect(formatRecordTime(4.35)).toBe('04.3s');
    expect(formatRecordTime(75)).toBe('01:15');
  });
});
