import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setTouching } from './editFeedback';
import { useGameStore } from './gameStore';
import {
  restartTutorial,
  selectLesson,
  skipLesson,
  trackTutorial,
  useTutorial,
} from './tutorial';

const lesson = () =>
  selectLesson(useTutorial.getState().seen, useGameStore.getState());

describe('tutorial store', () => {
  let stop: () => void;

  beforeEach(() => {
    vi.useFakeTimers();
    useGameStore.getState().selectLevel(0);
    restartTutorial();
    stop = trackTutorial();
  });

  afterEach(() => {
    stop();
    setTouching(false);
    vi.useRealTimers();
  });

  it('waits for the finger to lift before moving on', () => {
    setTouching(true);
    useGameStore.getState().setSegmentHeight(0, 3);
    vi.advanceTimersByTime(5000);
    expect(lesson()).toBe('height');
    setTouching(false);
    vi.advanceTimersByTime(1000);
    expect(lesson()).toBe('shape');
    expect(useTutorial.getState().handHidden).toBe(false);
  });

  it('does not take turning a ramp for raising it', () => {
    useGameStore.getState().setSegmentShape(0, 'a', 0.5);
    vi.advanceTimersByTime(1000);
    expect(useTutorial.getState().seen).toEqual(['shape']);
  });

  it('brings the hand back 3 s after an idle touch', () => {
    setTouching(true);
    setTouching(false);
    expect(useTutorial.getState().handHidden).toBe(true);
    vi.advanceTimersByTime(2900);
    expect(useTutorial.getState().handHidden).toBe(true);
    vi.advanceTimersByTime(200);
    expect(useTutorial.getState().handHidden).toBe(false);
  });

  it('ends the basics when the level is won, even without practising them', () => {
    useGameStore.getState().startRun();
    expect(useTutorial.getState().seen).toEqual(['launch']);
    useGameStore.getState().completeLevel(3);
    expect(useTutorial.getState().seen).toEqual(['height', 'shape', 'launch']);
  });

  it('shows a loose hint only until the next launch', () => {
    skipLesson('height');
    useGameStore.getState().selectLevel(1);
    expect(lesson()).toBe('shift');
    useGameStore.getState().startRun();
    expect(useTutorial.getState().seen).toContain('shift');
    expect(useTutorial.getState().seen).not.toContain('edge');
  });

  it('does not count undo or a new level as practice', () => {
    useGameStore.getState().setSegmentHeight(0, 3);
    vi.advanceTimersByTime(1000);
    restartTutorial();
    useGameStore.getState().undoSegments();
    useGameStore.getState().selectLevel(2);
    vi.advanceTimersByTime(1000);
    expect(useTutorial.getState().seen).toEqual([]);
  });
});
