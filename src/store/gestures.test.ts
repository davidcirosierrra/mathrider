import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  createGestureController,
  type GestureFeedback,
} from '../core/gestureController';
import type { Point } from '../core/gestures';
import { getLaunchX, getLaunchY, getWeightAnchor } from '../core/launchPad';
import { getLevelByIndex } from '../core/levels';
import { gravityToWeightDrop } from '../core/physicsControls';
import { evaluateSegments } from '../core/piecewise';
import { useGameStore } from './gameStore';

/** Cámara de juguete: 50 px por unidad, sin perspectiva. */
const PX = 50;
const toScreen = (x: number, y: number): Point => ({
  x: 600 + x * PX,
  y: 300 - y * PX,
});
const toWorld = (p: Point): Point => ({
  x: (p.x - 600) / PX,
  y: (300 - p.y) / PX,
});

const game = () => useGameStore.getState();
const level = () => getLevelByIndex(game().currentLevelIndex);
const segment = (i: number) => game().segments[i]!;

function setup() {
  const feedback = {
    setEdit: vi.fn(),
    setPhysics: vi.fn(),
    setTouching: vi.fn(),
    flashKind: vi.fn(),
    playClick: vi.fn(),
    playLaunch: vi.fn(),
  } satisfies GestureFeedback;
  const controller = createGestureController({
    getGame: () => ({
      ...game(),
      level: level(),
      canEdit: game().status !== 'running' && game().status !== 'won',
    }),
    view: { toScreen, toWorld },
    feedback,
  });
  let at = 0;
  return {
    feedback,
    controller,
    down: (p: Point, id = 1) =>
      controller.pointerDown({ id, p, isTouch: true, at: (at += 10) }),
    move: (p: Point, id = 1) => controller.pointerMove({ id, p }),
    up: (p: Point, id = 1, isCancelled = false) =>
      controller.pointerEnd({ id, p, at: (at += 10) }, isCancelled),
    wait: (ms: number) => (at += ms),
  };
}

const offset = (p: Point, dx: number, dy: number): Point => ({
  x: p.x + dx,
  y: p.y + dy,
});
const orb = () => toScreen(getLaunchX(level()), getLaunchY(level()));
/** Centro del segundo tramo de la fase 1, [0, 5.5]. */
const middle = toScreen(2.75, 1.5);

describe('gestures', () => {
  beforeEach(() => {
    game().selectLevel(0);
  });

  it('raises a segment with one finger and undoes it in one step', () => {
    const { down, move, up } = setup();
    const before = segment(1).y0;
    down(middle);
    move(offset(middle, 0, -30));
    move(offset(middle, 0, -50));
    up(offset(middle, 0, -50));
    expect(game().selectedSegmentIndex).toBe(1);
    expect(segment(1).y0).toBeCloseTo(before + 1, 2);
    expect(game().segmentHistory).toHaveLength(1);
    game().undoSegments();
    expect(segment(1).y0).toBe(before);
  });

  it('locks the axis: a gesture that starts sideways never lifts', () => {
    const { down, move, up } = setup();
    const { y0, x0 } = segment(1);
    down(middle);
    move(offset(middle, 25, 0));
    move(offset(middle, 50, -80));
    up(offset(middle, 50, -80));
    expect(segment(1).y0).toBe(y0);
    expect(segment(1).x0).toBeCloseTo(x0 + 1, 2);
  });

  it('moves an end when grabbed near it', () => {
    const { down, move, up } = setup();
    const end = toScreen(5.3, 1.5);
    down(end);
    move(offset(end, -50, 0));
    up(offset(end, -50, 0));
    expect(segment(1).xEnd).toBeCloseTo(4.5, 2);
  });

  it('changes the function with a double tap, not with two slow ones', () => {
    const { down, up, wait, feedback } = setup();
    const tap = () => {
      down(middle);
      up(middle);
    };
    tap();
    wait(500);
    tap();
    expect(segment(1).kind).toBe('sin');
    tap();
    expect(segment(1).kind).toBe('line');
    expect(feedback.flashKind).toHaveBeenCalledWith(1);
  });

  it('shapes with two fingers and pinches the width', () => {
    const { down, move, up } = setup();
    const { a, xStart, xEnd } = segment(1);
    const left = offset(middle, -40, 0);
    const right = offset(middle, 40, 0);
    // Los dos dedos avanzan a la vez, un poco cada uno
    const drag = (dLeft: [number, number], dRight: [number, number]) => {
      down(left, 1);
      down(right, 2);
      for (let k = 1; k <= 10; k++) {
        move(offset(left, (dLeft[0] * k) / 10, (dLeft[1] * k) / 10), 1);
        move(offset(right, (dRight[0] * k) / 10, (dRight[1] * k) / 10), 2);
      }
      up(left, 1);
      up(right, 2);
    };
    drag([0, -24], [0, -24]);
    expect(segment(1).a).toBeGreaterThan(a);
    drag([20, 0], [-20, 0]);
    expect(segment(1).xEnd - segment(1).xStart).toBeLessThan(xEnd - xStart);
  });

  it('turns a ramp around its centre and back to where it was', () => {
    const { down, move, up } = setup();
    game().setSegmentKind(1, 'line');
    const edits = game().segmentHistory.length;
    const heightAt = (x: number) =>
      evaluateSegments(game().segments)[1]!.evaluate(x)!;
    const { xStart, xEnd } = segment(1);
    const centre = (xStart + xEnd) / 2;
    const before = [xStart, centre, xEnd].map(heightAt);
    const finger = (sign: number, angle: number) =>
      offset(middle, sign * 60 * Math.cos(angle), -sign * 60 * Math.sin(angle));
    const turn = (angle: number) => {
      move(finger(-1, angle), 1);
      move(finger(1, angle), 2);
    };

    down(finger(-1, 0), 1);
    down(finger(1, 0), 2);
    for (let k = 1; k <= 10; k++) turn(k * 0.05);
    expect(heightAt(centre)).toBeCloseTo(before[1]!, 6);
    expect(heightAt(xEnd)).toBeGreaterThan(before[2]! + 0.5);
    expect(heightAt(xStart)).toBeLessThan(before[0]! - 0.5);

    const turned = segment(1);
    for (let k = 9; k >= 0; k--) turn(k * 0.05);
    [xStart, centre, xEnd].forEach((x, i) =>
      expect(heightAt(x)).toBeCloseTo(before[i]!, 6)
    );
    turn(0.5);
    expect(segment(1)).toEqual(turned);
    up(finger(-1, 0.5), 1);
    up(finger(1, 0.5), 2);
    expect(game().segmentHistory).toHaveLength(edits + 1);
  });

  it('pulls the orb to launch and does nothing if it is cancelled', () => {
    const { down, move, up, feedback } = setup();
    const start = orb();
    const pulled = offset(start, -80, 0);

    down(start);
    move(pulled);
    expect(game().slingshotPull?.dx).toBeCloseTo(-1.6, 2);
    up(pulled, 1, true);
    expect(game().slingshotPull).toBeNull();
    expect(game().status).toBe('idle');

    down(start);
    move(pulled);
    up(pulled);
    expect(game().status).toBe('running');
    expect(game().initialSpeed).toBeGreaterThan(4);
    expect(feedback.playLaunch).toHaveBeenCalledOnce();
  });

  it('ignores the bridge during a run', () => {
    const { down, move, up } = setup();
    game().startRun();
    const before = game().segments;
    expect(down(middle)).toBe(false);
    move(offset(middle, 0, -50));
    up(middle);
    expect(game().segments).toBe(before);
  });

  it('hangs the weight lower for more gravity; a double tap resets it', () => {
    game().selectLevel(4);
    const { down, move, up } = setup();
    const { gravity } = level().defaultPhysics;
    const anchor = getWeightAnchor(level());
    const weight = () =>
      toScreen(anchor.x, anchor.y - gravityToWeightDrop(game().gravity));

    const start = weight();
    down(start);
    move(offset(start, 0, 25));
    up(offset(start, 0, 25));
    expect(game().gravity).toBeGreaterThan(gravity);

    for (let i = 0; i < 2; i++) {
      down(weight());
      up(weight());
    }
    expect(game().gravity).toBe(gravity);
  });

  it('opens the bounce ring from level 5 on by tapping the orb', () => {
    const { down, up } = setup();
    down(orb());
    up(orb());
    expect(game().physicsOpen).toBe(false);
    game().selectLevel(4);
    down(orb());
    up(orb());
    expect(game().physicsOpen).toBe(true);
  });

  it('gives up when a third finger lands', () => {
    const { down, move, up } = setup();
    const before = game().segments;
    [1, 2, 3].forEach((id) => down(offset(middle, id * 10, 0), id));
    move(offset(middle, 0, -90), 1);
    expect(game().segments).toBe(before);
    [1, 2, 3].forEach((id) => up(middle, id));
    expect(game().segmentHistory).toHaveLength(0);
  });
});
