import { useEffect } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import {
  distanceToPolyline,
  fingerAngle,
  lockDrag,
  lockTwoFinger,
  MOUSE_SLOP,
  pinchRange,
  rotateShape,
  TOUCH_SLOP,
  wrapAngle,
  type Point,
} from '../../core/gestures';
import { getLevelByIndex } from '../../core/levels';
import {
  gravityToWeightDrop,
  MAX_PULL_DIST,
  pullToLaunch,
  weightDropToGravity,
} from '../../core/physicsControls';
import {
  buildEvaluatedSegments,
  HEIGHT_SLIDER,
  type SegmentDef,
} from '../../core/piecewise';
import { useGameStore } from '../../store/gameStore';
import { playClickSound, playLaunchSound } from '../../utils/sound';

const TOUCH_REACH = 28;
const MOUSE_REACH = 12;
const HANDLE_REACH = 24;
const MOBIUS_REACH = 38;
const WEIGHT_REACH = 34;
const DOUBLE_TAP_MS = 320;
const DOUBLE_TAP_DISTANCE = 40;
/** A second finger this soon after the first still turns a drag into a pinch. */
const SECOND_FINGER_GRACE_MS = 200;
const BRIDGE_EDGES_Z = [-1.25, 0, 1.25];

type Edge = 'xStart' | 'xEnd';
type Mode =
  | 'pending'
  | 'height'
  | 'edge'
  | 'two-pending'
  | 'pinch'
  | 'rotate'
  | 'mobius-pending'
  | 'slingshot'
  | 'weight-pending'
  | 'weight'
  | 'done';

interface Gesture {
  mode: Mode;
  index: number;
  /** Segment under the finger, which may differ from the handle being grabbed. */
  tapIndex: number;
  edge: Edge;
  segment: SegmentDef;
  startedAt: number;
  slop: number;
  start: Point;
  distance: number;
  lastAngle: number;
  angleDelta: number;
}

/**
 * Edits bridge segments by touch. Listens in the capture phase so a gesture
 * that starts on a segment never reaches OrbitControls.
 */
export function SegmentGestures() {
  const camera = useThree((s) => s.camera);
  const gl = useThree((s) => s.gl);
  const connected = useThree((s) => s.events.connected) as HTMLElement | undefined;
  const controls = useThree((s) => s.controls) as OrbitControlsImpl | null;

  useEffect(() => {
    const element = connected ?? gl.domElement;
    const pointers = new Map<number, Point>();
    /** Pointers OrbitControls saw go down and must also see go up. */
    const cameraPointers = new Set<number>();
    const raycaster = new THREE.Raycaster();
    const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
    let gesture: Gesture | null = null;
    let lastTap = { index: -1, at: 0, x: 0, y: 0 };
    let lastWeightTap = 0;
    let cameraDownAt: Point | null = null;

    const store = () => useGameStore.getState();
    const canEdit = () => {
      const { status } = store();
      return status !== 'running' && status !== 'won';
    };

    const toScreen = (x: number, y: number, z = 0): Point => {
      const rect = gl.domElement.getBoundingClientRect();
      const v = new THREE.Vector3(x, y, z).project(camera);
      return {
        x: rect.left + ((v.x + 1) / 2) * rect.width,
        y: rect.top + ((1 - v.y) / 2) * rect.height,
      };
    };

    const toWorld = (p: Point): THREE.Vector3 | null => {
      const rect = gl.domElement.getBoundingClientRect();
      raycaster.setFromCamera(
        new THREE.Vector2(
          ((p.x - rect.left) / rect.width) * 2 - 1,
          1 - ((p.y - rect.top) / rect.height) * 2
        ),
        camera
      );
      return raycaster.ray.intersectPlane(plane, new THREE.Vector3());
    };

    const pick = (p: Point, reach: number) => {
      let best: { index: number; x: number; distance: number } | null = null;
      for (const item of buildEvaluatedSegments(store().segments)) {
        const { xStart, xEnd } = item.segment;
        for (const z of BRIDGE_EDGES_Z) {
          const line = Array.from({ length: 25 }, (_, i) => {
            const x = xStart + ((xEnd - xStart) * i) / 24;
            const y = item.evaluate(x) ?? item.anchorY;
            return toScreen(x, THREE.MathUtils.clamp(y, -6.5, 7.5), z);
          });
          const { distance, t } = distanceToPolyline(p, line);
          if (distance <= reach && (!best || distance < best.distance)) {
            best = { index: item.index, x: xStart + (xEnd - xStart) * t, distance };
          }
        }
      }
      return best;
    };

    /** The selected segment's end handles win over whatever lies beneath them. */
    const pickHandle = (p: Point): { edge: Edge; distance: number } | null => {
      const { segments, selectedSegmentIndex } = store();
      const item = buildEvaluatedSegments(segments)[selectedSegmentIndex];
      if (!item) return null;
      const [start, end] = (['xStart', 'xEnd'] as const).map((edge) => {
        const x = item.segment[edge];
        const at = toScreen(x, item.evaluate(x) ?? item.anchorY);
        return Math.hypot(at.x - p.x, at.y - p.y);
      }) as [number, number];
      const distance = Math.min(start, end);
      if (distance > HANDLE_REACH) return null;
      return { edge: start < end ? 'xStart' : 'xEnd', distance };
    };

    const mobiusDistance = (p: Point): number => {
      const level = getLevelByIndex(store().currentLevelIndex);
      const at = toScreen(level.domain[0] - 0.78, level.startY + 0.65);
      return Math.hypot(at.x - p.x, at.y - p.y);
    };

    const weightDistance = (p: Point): number => {
      const state = store();
      if (!state.physicsOpen) return Infinity;
      const level = getLevelByIndex(state.currentLevelIndex);
      const drop = gravityToWeightDrop(state.gravity);
      const at = toScreen(level.domain[0] - 0.78, level.startY - 0.28 - drop);
      return Math.hypot(at.x - p.x, at.y - p.y);
    };

    const claim = (event: Event) => {
      event.preventDefault();
      event.stopImmediatePropagation();
    };

    const startGesture = (
      index: number,
      tapIndex: number,
      edge: Edge,
      p: Point,
      slop: number,
      startedAt: number
    ) => {
      store().selectSegment(index);
      store().beginSegmentGesture();
      gesture = {
        mode: 'pending',
        index,
        tapIndex,
        edge,
        segment: store().segments[index]!,
        startedAt,
        slop,
        start: p,
        distance: 0,
        lastAngle: 0,
        angleDelta: 0,
      };
    };

    const startTwoFinger = (g: Gesture) => {
      const [a, b] = [...pointers.values()] as [Point, Point];
      g.mode = 'two-pending';
      g.segment = store().segments[g.index]!;
      g.distance = Math.hypot(b.x - a.x, b.y - a.y);
      g.lastAngle = fingerAngle(a, b);
      g.angleDelta = 0;
    };

    const onPointerDown = (event: PointerEvent) => {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      // Botones HTML dentro de la escena (repetir tiro)
      if (event.target instanceof Element && event.target.closest('button')) return;
      const p = { x: event.clientX, y: event.clientY };
      const isTouch = event.pointerType !== 'mouse';
      const reach = isTouch ? TOUCH_REACH : MOUSE_REACH;

      if (gesture) {
        pointers.set(event.pointerId, p);
        claim(event);
        const early = event.timeStamp - gesture.startedAt < SECOND_FINGER_GRACE_MS;
        if (pointers.size === 2 && (gesture.mode === 'pending' || early)) {
          startTwoFinger(gesture);
        } else if (pointers.size > 2) {
          gesture.mode = 'done';
        }
        return;
      }

      if (canEdit()) {
        if (pointers.size === 0) {
          const wDist = weightDistance(p);
          const mDist = mobiusDistance(p);
          const handle = pickHandle(p);
          const handleDist = handle?.distance ?? Infinity;

          if (wDist <= WEIGHT_REACH && wDist <= mDist && wDist <= handleDist) {
            pointers.set(event.pointerId, p);
            claim(event);
            element.setPointerCapture(event.pointerId);
            gesture = {
              mode: 'weight-pending',
              index: 0,
              tapIndex: -1,
              edge: 'xStart',
              segment: store().segments[0]!,
              startedAt: event.timeStamp,
              slop: isTouch ? TOUCH_SLOP : MOUSE_SLOP,
              start: p,
              distance: 0,
              lastAngle: 0,
              angleDelta: 0,
            };
            return;
          }

          if (mDist <= MOBIUS_REACH && mDist <= handleDist) {
            pointers.set(event.pointerId, p);
            claim(event);
            element.setPointerCapture(event.pointerId);
            gesture = {
              mode: 'mobius-pending',
              index: 0,
              tapIndex: -1,
              edge: 'xStart',
              segment: store().segments[0]!,
              startedAt: event.timeStamp,
              slop: isTouch ? TOUCH_SLOP : MOUSE_SLOP,
              start: p,
              distance: 0,
              lastAngle: 0,
              angleDelta: 0,
            };
            return;
          }

          const edge = handle?.edge ?? null;
          const hit = pick(p, reach);
          if (edge || hit) {
            if (store().physicsOpen) store().setPhysicsOpen(false);
            const selected = store().selectedSegmentIndex;
            const index = edge ? selected : hit!.index;
            const seg = store().segments[index]!;
            const half = hit && hit.x > (seg.xStart + seg.xEnd) / 2 ? 'xEnd' : 'xStart';
            pointers.set(event.pointerId, p);
            claim(event);
            element.setPointerCapture(event.pointerId);
            startGesture(
              index,
              hit?.index ?? index,
              edge ?? half,
              p,
              isTouch ? TOUCH_SLOP : MOUSE_SLOP,
              event.timeStamp
            );
            return;
          }
        } else if (pointers.size === 1) {
          // Fingers rarely land exactly on a thin bridge: a pinch around it counts too.
          const [first] = [...pointers.values()] as [Point];
          const middle = { x: (first.x + p.x) / 2, y: (first.y + p.y) / 2 };
          const hit = pick(p, reach) ?? pick(middle, reach);
          if (hit) {
            pointers.set(event.pointerId, p);
            claim(event);
            element.setPointerCapture(event.pointerId);
            if (controls) controls.enabled = false;
            startGesture(
              hit.index,
              hit.index,
              'xStart',
              p,
              TOUCH_SLOP,
              event.timeStamp
            );
            startTwoFinger(gesture!);
            return;
          }
        }
      }

      pointers.set(event.pointerId, p);
      cameraPointers.add(event.pointerId);
      if (cameraPointers.size === 1) cameraDownAt = p;
    };

    const onPointerMove = (event: PointerEvent) => {
      if (!pointers.has(event.pointerId)) return;
      const p = { x: event.clientX, y: event.clientY };
      pointers.set(event.pointerId, p);
      if (!gesture) return;
      claim(event);

      const g = gesture;
      if (!canEdit()) g.mode = 'done';

      if (g.mode === 'mobius-pending') {
        if (Math.hypot(p.x - g.start.x, p.y - g.start.y) >= g.slop) {
          g.mode = 'slingshot';
        }
      }
      if (g.mode === 'slingshot') {
        const to = toWorld(p);
        if (!to) return;
        const level = getLevelByIndex(store().currentLevelIndex);
        const launchX = level.domain[0] - 0.78;
        const launchY = level.startY + 0.65;
        let dx = Math.min(0.15, to.x - launchX);
        let dy = to.y - launchY;
        const len = Math.hypot(dx, dy);
        if (len > MAX_PULL_DIST) {
          dx = (dx / len) * MAX_PULL_DIST;
          dy = (dy / len) * MAX_PULL_DIST;
        }
        store().setSlingshotPull({ dx, dy });
        return;
      }

      if (g.mode === 'weight-pending') {
        if (Math.hypot(p.x - g.start.x, p.y - g.start.y) >= g.slop) {
          g.mode = 'weight';
        }
      }
      if (g.mode === 'weight') {
        const to = toWorld(p);
        if (!to) return;
        const level = getLevelByIndex(store().currentLevelIndex);
        const drop = level.startY - 0.28 - to.y;
        store().setPhysics('gravity', weightDropToGravity(drop));
        return;
      }

      if (g.mode === 'pending') {
        g.mode = lockDrag(p.x - g.start.x, p.y - g.start.y, g.slop) ?? 'pending';
      }

      if (g.mode === 'height' || g.mode === 'edge') {
        const from = toWorld(g.start);
        const to = toWorld(p);
        if (!from || !to) return;
        if (g.mode === 'height') {
          const y0 = THREE.MathUtils.clamp(
            g.segment.y0 + to.y - from.y,
            HEIGHT_SLIDER.min,
            HEIGHT_SLIDER.max
          );
          store().setSegmentParam(g.index, 'y0', +y0.toFixed(2));
        } else {
          store().setSegmentBounds(g.index, g.edge, g.segment[g.edge] + to.x - from.x);
        }
        return;
      }

      if (pointers.size !== 2) return;
      const [a, b] = [...pointers.values()] as [Point, Point];
      const distance = Math.hypot(b.x - a.x, b.y - a.y);
      const angle = fingerAngle(a, b);
      g.angleDelta += wrapAngle(angle - g.lastAngle);
      g.lastAngle = angle;

      if (g.mode === 'two-pending') {
        g.mode = lockTwoFinger(g.distance, distance, g.angleDelta) ?? 'two-pending';
      }
      if (g.mode === 'pinch') {
        const { xStart, xEnd, y0 } = g.segment;
        const centre = (xStart + xEnd) / 2;
        const left = toScreen(centre - 0.5, y0);
        const right = toScreen(centre + 0.5, y0);
        const pxPerUnit = Math.hypot(right.x - left.x, right.y - left.y);
        store().setSegmentRange(
          g.index,
          ...pinchRange(g.segment, (distance - g.distance) / pxPerUnit)
        );
      } else if (g.mode === 'rotate') {
        const a = rotateShape(g.segment, g.angleDelta);
        if (a !== null) store().setSegmentParam(g.index, 'a', a);
      }
    };

    // Event timestamps keep double taps reliable when slow frames delay handlers.
    const onTap = (g: Gesture, now: number) => {
      const isDouble =
        lastTap.index === g.tapIndex &&
        now - lastTap.at < DOUBLE_TAP_MS &&
        Math.hypot(g.start.x - lastTap.x, g.start.y - lastTap.y) < DOUBLE_TAP_DISTANCE;
      const state = store();
      playClickSound(state.audioEnabled);
      state.selectSegment(g.tapIndex);
      if (!isDouble) {
        lastTap = { index: g.tapIndex, at: now, ...g.start };
        return;
      }
      lastTap = { index: -1, at: 0, x: 0, y: 0 };
      const kinds = getLevelByIndex(state.currentLevelIndex).allowedKinds;
      const current = kinds.indexOf(state.segments[g.tapIndex]!.kind);
      state.setSegmentKind(g.tapIndex, kinds[(current + 1) % kinds.length]!);
    };

    const onPointerEnd = (event: PointerEvent) => {
      if (!pointers.delete(event.pointerId)) return;
      const ownedByCamera = cameraPointers.delete(event.pointerId);
      if (gesture) {
        if (!ownedByCamera) claim(event);
        if (event.type === 'pointerup' && canEdit()) {
          if (gesture.mode === 'pending') {
            onTap(gesture, event.timeStamp);
          } else if (gesture.mode === 'mobius-pending') {
            const state = store();
            playClickSound(state.audioEnabled);
            state.setPhysicsOpen(!state.physicsOpen);
          } else if (gesture.mode === 'slingshot') {
            const state = store();
            const pull = state.slingshotPull;
            state.setSlingshotPull(null);
            const launch = pull ? pullToLaunch(pull.dx, pull.dy) : null;
            if (launch) {
              state.setPhysics('initialSpeed', launch.speed);
              state.setLaunchAngle(launch.angle);
              playLaunchSound(state.audioEnabled);
              state.startRun();
            }
          } else if (gesture.mode === 'weight-pending') {
            const now = event.timeStamp;
            if (now - lastWeightTap < DOUBLE_TAP_MS) {
              lastWeightTap = 0;
              const state = store();
              const level = getLevelByIndex(state.currentLevelIndex);
              playClickSound(state.audioEnabled);
              state.setPhysics('gravity', level.defaultPhysics.gravity);
            } else {
              lastWeightTap = now;
            }
          }
        } else if (gesture.mode === 'slingshot') {
          store().setSlingshotPull(null);
        }
        gesture.mode = 'done';
        if (pointers.size === 0) {
          gesture = null;
          store().endSegmentGesture();
        }
      } else if (
        ownedByCamera &&
        event.type === 'pointerup' &&
        cameraDownAt &&
        store().physicsOpen &&
        Math.hypot(event.clientX - cameraDownAt.x, event.clientY - cameraDownAt.y) < 8
      ) {
        store().setPhysicsOpen(false);
      }
      if (pointers.size === 0) {
        cameraDownAt = null;
        if (controls) controls.enabled = true;
      }
    };

    const onWheel = (event: WheelEvent) => {
      if (gesture || !canEdit()) return;
      const hit = pick({ x: event.clientX, y: event.clientY }, MOUSE_REACH);
      if (!hit) return;
      claim(event);
      const state = store();
      const seg = state.segments[hit.index]!;
      // Browsers report Shift + wheel as horizontal scrolling.
      const step = -Math.sign(event.deltaY || event.deltaX);
      state.selectSegment(hit.index);
      if (event.shiftKey) {
        const a = rotateShape(seg, step * 0.06);
        if (a !== null) state.setSegmentParam(hit.index, 'a', a);
      } else {
        state.setSegmentRange(hit.index, ...pinchRange(seg, step * 0.3));
      }
    };

    const capture = { capture: true };
    element.addEventListener('pointerdown', onPointerDown, capture);
    element.addEventListener('pointermove', onPointerMove, capture);
    // Camera drags can be released over the HUD, so ends are watched globally.
    window.addEventListener('pointerup', onPointerEnd, capture);
    window.addEventListener('pointercancel', onPointerEnd, capture);
    element.addEventListener('wheel', onWheel, { capture: true, passive: false });
    return () => {
      element.removeEventListener('pointerdown', onPointerDown, capture);
      element.removeEventListener('pointermove', onPointerMove, capture);
      window.removeEventListener('pointerup', onPointerEnd, capture);
      window.removeEventListener('pointercancel', onPointerEnd, capture);
      element.removeEventListener('wheel', onWheel, capture);
      if (gesture) store().endSegmentGesture();
      if (controls) controls.enabled = true;
    };
  }, [camera, connected, controls, gl]);

  return null;
}
