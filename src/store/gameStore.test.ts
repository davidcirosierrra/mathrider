import { beforeEach, describe, expect, it } from 'vitest';
import { LEVELS, WORLD_ORDER } from '../core/levels';
import { getTotalScore } from '../core/progress';
import { formatRecordTime } from '../utils/format';
import { isGameCovered, useGameStore } from './gameStore';

describe('gameStore', () => {
  beforeEach(() => {
    useGameStore.getState().selectLevel(0);
    useGameStore.setState({
      progress: {},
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

  // La primera: el resto del archivo ya tiene mathjs cargado
  it('waits for mathjs before judging a free-form expression', async () => {
    const store = useGameStore.getState();
    store.selectLevel(8);
    store.setSegmentKind(0, 'custom');
    store.setSegmentCustomExpr(0, '0.5 * sin(x) + 1');
    expect(useGameStore.getState().equationError?.error.code).toBe('loading');
    await store.prepareCustomKind();
    expect(useGameStore.getState().equationError).toBeNull();
  });

  it('does not start a run while a free-form expression is invalid', () => {
    const store = useGameStore.getState();
    store.selectLevel(8);
    store.setSegmentKind(0, 'custom');
    store.setSegmentCustomExpr(0, 'sin(x +');
    expect(useGameStore.getState().equationError?.index).toBe(0);
    store.startRun();
    expect(useGameStore.getState().status).toBe('idle');
    expect(useGameStore.getState().attempts).toBe(0);

    store.setSegmentCustomExpr(0, '0.5 * sin(x) + 1');
    expect(useGameStore.getState().equationError).toBeNull();
    store.startRun();
    expect(useGameStore.getState().status).toBe('running');
    expect(useGameStore.getState().attempts).toBe(1);
  });

  it('tracks timer, win completion, best records, and level progression', () => {
    const store = useGameStore.getState();
    store.startRun();
    store.completeLevel(4.2);

    const afterWin = useGameStore.getState();
    expect(afterWin.status).toBe('won');
    expect(afterWin.lastWin?.isNewRecord).toBe(true);
    expect(afterWin.progress['sine-1']?.time).toBe(4.2);

    // Más lento: no pisa el récord
    store.startRun();
    store.completeLevel(6.5);
    expect(useGameStore.getState().lastWin?.isNewRecord).toBe(false);
    expect(useGameStore.getState().progress['sine-1']?.time).toBe(4.2);

    // Advance to next level
    store.nextLevel();
    expect(useGameStore.getState().currentLevelIndex).toBe(1);
    expect(useGameStore.getState().status).toBe('idle');
    expect(useGameStore.getState().attempts).toBe(0);
  });

  it('adds to the total exactly what the win screen shows', () => {
    const store = useGameStore.getState();
    store.startRun();
    [0, 1, 2].forEach(store.collectRelic);
    store.completeLevel(5);
    const { lastWin, progress } = useGameStore.getState();
    expect(lastWin).toMatchObject({ score: 2250, stars: 3, relics: 3 });
    expect(getTotalScore(progress)).toBe(2250);
  });

  it('announces the ending with the last pending level, whichever it is', () => {
    const record = { time: 5, stars: 3, score: 2000, bridge: [] };
    const store = useGameStore.getState();
    const others = LEVELS.filter(({ id }) => id !== 'sine-2');
    useGameStore.setState({
      progress: Object.fromEntries(others.map(({ id }) => [id, record])),
    });
    // La última del mapa no es la última que falta
    store.selectLevel(9);
    store.nextLevel();
    expect(useGameStore.getState().currentLevelIndex).toBe(1);

    const win = () => {
      store.startRun();
      store.completeLevel(4);
      return useGameStore.getState().lastWin;
    };
    expect(win()?.isGameCompleted).toBe(true);
    expect(win()?.isGameCompleted).toBe(false);
    const { bridge, launch } = useGameStore.getState().progress['sine-2']!;
    const { gravity, restitution } = LEVELS[1]!.defaultPhysics;
    expect(launch).toEqual({
      speed: LEVELS[1]!.initialSpeed,
      angle: 0,
      gravity,
      restitution,
    });
    expect(bridge).toHaveLength(LEVELS[1]!.segmentCount);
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

  it('changes only the edited segment, and lets functions repeat', () => {
    const store = useGameStore.getState();
    store.selectLevel(6);
    const before = useGameStore.getState().segments;
    for (const kind of ['tanh', 'sin', 'tanh'] as const) {
      store.setSegmentKind(0, kind);
      const after = useGameStore.getState().segments;
      expect(after[0]!.kind).toBe(kind);
      // Los mismos objetos, no solo iguales
      after.slice(1).forEach((seg, i) => expect(seg).toBe(before[i + 1]));
    }
  });

  it('remembers the shape of each function when cycling through kinds', () => {
    const store = useGameStore.getState();
    store.setSegmentShape(0, 'a', 0.7);
    store.setSegmentKind(0, 'sin');
    store.setSegmentShape(0, 'a', -2);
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
    store.setSegmentHeight(0, 2.5);
    store.setSegmentHeight(0, 3);
    store.endSegmentGesture();
    expect(useGameStore.getState().segmentHistory).toHaveLength(1);

    store.undoSegments();
    expect(useGameStore.getState().segments).toBe(original);
    expect(useGameStore.getState().segmentHistory).toHaveLength(0);
  });

  it('keeps the menu under what it opens, until the player leaves it', () => {
    const store = useGameStore.getState();
    const isMenuOpen = () => useGameStore.getState().isMenuOpen;
    const isCovered = () => isGameCovered(useGameStore.getState());
    store.setMenuOpen(true);
    expect(isCovered()).toBe(false);

    store.setSettingsOpen(true);
    expect(isCovered()).toBe(true);
    store.setSettingsOpen(false);
    store.openHelp();
    expect(isCovered()).toBe(true);
    store.closeHelp();
    store.setLevelSelectorOpen(true);
    expect(isCovered()).toBe(true);
    store.setLevelSelectorOpen(false);
    expect(isCovered()).toBe(false);
    expect(isMenuOpen()).toBe(true);

    store.selectLevel(1);
    expect(isMenuOpen()).toBe(false);
    store.setMenuOpen(true);
    store.setScreen('game');
    expect(isMenuOpen()).toBe(false);
  });

  it('formats record times cleanly', () => {
    expect(formatRecordTime(undefined)).toBe('--:--');
    expect(formatRecordTime(4.35)).toBe('04.3s');
    // 3,8 en coma flotante es 3,7999…: truncado perdía una décima
    expect(formatRecordTime(3.8)).toBe('03.8s');
    expect(formatRecordTime(3.78)).toBe('03.8s');
    expect(formatRecordTime(12)).toBe('12.0s');
    expect(formatRecordTime(59.96)).toBe('01:00');
    expect(formatRecordTime(75)).toBe('01:15');
  });
});
