import { useEffect } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import {
  distanceToPolyline,
  fingerAngle,
  lockDrag,
  lockTwoFinger,
  MOUSE_SLOP,
  pinchRange,
  rotateShape,
  segmentZone,
  slideParam,
  stretchShape,
  TOUCH_SLOP,
  wrapAngle,
  type Point,
  type TwoFingerMode,
} from '../../core/gestures';
import {
  getLaunchX,
  getLaunchY,
  getRingBase,
  getWeightAnchor,
} from '../../core/launchPad';
import { getLevelByIndex } from '../../core/levels';
import { clamp } from '../../core/math';
import {
  bounceToRestitution,
  gravityToWeightDrop,
  hasPhysicsControls,
  MAX_PULL_DIST,
  pullToLaunch,
  restitutionToBounce,
  weightDropToGravity,
} from '../../core/physicsControls';
import {
  buildEvaluatedSegments,
  canShift,
  getOrigin,
  HEIGHT_SLIDER,
  nextKind,
  type EvaluatedSegment,
  type SegmentDef,
} from '../../core/piecewise';
import {
  BRIDGE_WIDTH,
  TERRAIN_Y_MAX,
  TERRAIN_Y_MIN,
} from '../../core/terrainGeometry';
import {
  flashKind,
  setEditFeedback,
  setPhysicsFeedback,
  setTouching,
} from '../../store/editFeedback';
import { useGameStore } from '../../store/gameStore';
import { playClickSound, playLaunchSound } from '../../utils/sound';

/** Px a los lados del puente que aún cuentan como su tramo extremo. */
const COLUMN_REACH = 28;
const MOUSE_REACH = 12;
/** Margen (px) a favor del tramo elegido junto a una unión, y del orbe junto al puente. */
const SELECTED_BIAS = 8;
const ORB_BIAS = 8;
const MOBIUS_REACH = 38;
const WEIGHT_REACH = 34;
const RING_REACH = 34;
const DOUBLE_TAP_MS = 320;
const DOUBLE_TAP_REACH = 32;
const BRIDGE_EDGES_Z = [-BRIDGE_WIDTH / 2, 0, BRIDGE_WIDTH / 2];

const midpoint = (a: Point, b: Point): Point => ({
  x: (a.x + b.x) / 2,
  y: (a.y + b.y) / 2,
});

type Edge = 'xStart' | 'xEnd';
/** Qué mueve el dedo al ir de lado: un extremo o la curva entera. */
type Lateral = Edge | 'x0';
type Mode =
  | 'pending'
  | 'height'
  | 'edge'
  | 'shift'
  | 'two-pending'
  | TwoFingerMode
  | 'mobius-pending'
  | 'slingshot'
  | 'weight-pending'
  | 'weight'
  | 'ring-pending'
  | 'ring'
  | 'done';

interface Gesture {
  mode: Mode;
  index: number;
  lateral: Lateral;
  segment: SegmentDef;
  slop: number;
  start: Point;
  /** Posición inicial de los dos dedos. */
  fingers: [Point, Point];
  lastAngle: number;
  angleDelta: number;
}

/**
 * El dedo (o el botón izquierdo) solo edita: cada tramo responde en toda su
 * franja vertical de pantalla. Escucha en fase de captura para que nada llegue
 * a OrbitControls; la cámara se mueve con el giroscopio o el botón derecho.
 */
export function SegmentGestures() {
  const camera = useThree((s) => s.camera);
  const gl = useThree((s) => s.gl);
  const connected = useThree(
    (s) => s.events.connected as HTMLElement | undefined
  );

  useEffect(() => {
    const element = connected ?? gl.domElement;
    const pointers = new Map<number, Point>();
    const raycaster = new THREE.Raycaster();
    const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
    let gesture: Gesture | null = null;
    let lastPhysicsTap = { key: '', at: 0 };
    let lastTap: { index: number; at: number; p: Point } | null = null;
    /** Toque fuera de todo tramo: solo sirve para cerrar la física. */
    let emptyTapAt: Point | null = null;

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

    const screenCurve = (
      item: EvaluatedSegment,
      z: number,
      from = -Infinity
    ): Point[] => {
      const { xEnd } = item.segment;
      const xStart = Math.max(from, item.segment.xStart);
      return Array.from({ length: 25 }, (_, i) => {
        const x = xStart + ((xEnd - xStart) * i) / 24;
        const y = item.evaluate(x) ?? item.anchorY;
        return toScreen(x, clamp(y, TERRAIN_Y_MIN, TERRAIN_Y_MAX), z);
      });
    };

    /** Tramo sobre el que está el puntero, con precisión de `reach` px. */
    const pickNear = (p: Point, reach: number) => {
      let best: { index: number; distance: number } | null = null;
      // Lo que queda bajo Möbius no cuenta: ahí se agarra el orbe
      const from = getLevelByIndex(store().currentLevelIndex).domain[0];
      for (const item of buildEvaluatedSegments(store().segments)) {
        for (const z of BRIDGE_EDGES_Z) {
          const { distance } = distanceToPolyline(
            p,
            screenCurve(item, z, from)
          );
          if (distance <= reach && (!best || distance < best.distance)) {
            best = { index: item.index, distance };
          }
        }
      }
      return best;
    };

    /** Tramo cuya franja vertical contiene el punto; en un hueco, el más cercano. */
    const pickColumn = (p: Point) => {
      const selected = store().selectedSegmentIndex;
      let best: { index: number; lateral: Lateral } | null = null;
      let bestScore = Infinity;
      let left = Infinity;
      let right = -Infinity;
      for (const item of buildEvaluatedSegments(store().segments)) {
        const xs = screenCurve(item, 0).map((point) => point.x);
        const from = Math.min(...xs);
        const to = Math.max(...xs);
        left = Math.min(left, from);
        right = Math.max(right, to);
        const score =
          Math.max(from - p.x, p.x - to, 0) -
          (item.index === selected ? SELECTED_BIAS : 0);
        if (score < bestScore) {
          bestScore = score;
          const zone = segmentZone(p.x, from, to);
          const nearestEnd = p.x > (from + to) / 2 ? 'xEnd' : 'xStart';
          best = {
            index: item.index,
            lateral:
              zone !== 'centre' ? zone : canShift(item) ? 'x0' : nearestEnd,
          };
        }
      }
      return p.x < left - COLUMN_REACH || p.x > right + COLUMN_REACH
        ? null
        : best;
    };

    const mobiusDistance = (p: Point): number => {
      const level = getLevelByIndex(store().currentLevelIndex);
      const at = toScreen(getLaunchX(level), getLaunchY(level));
      return Math.hypot(at.x - p.x, at.y - p.y);
    };

    const weightDistance = (p: Point): number => {
      const state = store();
      const level = getLevelByIndex(state.currentLevelIndex);
      if (!hasPhysicsControls(level)) return Infinity;
      const anchor = getWeightAnchor(level);
      const at = toScreen(
        anchor.x,
        anchor.y - gravityToWeightDrop(state.gravity)
      );
      return Math.hypot(at.x - p.x, at.y - p.y);
    };

    const ringDistance = (p: Point): number => {
      const state = store();
      if (!state.physicsOpen) return Infinity;
      const level = getLevelByIndex(state.currentLevelIndex);
      const at = toScreen(
        getLaunchX(level),
        getRingBase(level) + restitutionToBounce(state.restitution)
      );
      return Math.hypot(at.x - p.x, at.y - p.y);
    };

    /** Doble toque en la pesa o el aro: vuelve al valor de la fase. */
    const tapPhysics = (key: 'gravity' | 'restitution', at: number) => {
      const isDouble =
        lastPhysicsTap.key === key && at - lastPhysicsTap.at < DOUBLE_TAP_MS;
      lastPhysicsTap = isDouble ? { key: '', at: 0 } : { key, at };
      if (!isDouble) return;
      const state = store();
      const level = getLevelByIndex(state.currentLevelIndex);
      playClickSound(state.audioEnabled);
      state.setPhysics(key, level.defaultPhysics[key]);
    };

    const claim = (event: Event) => {
      event.preventDefault();
      event.stopImmediatePropagation();
    };

    const startGesture = (
      index: number,
      lateral: Lateral,
      p: Point,
      slop: number
    ) => {
      store().selectSegment(index);
      store().beginSegmentGesture();
      gesture = {
        mode: 'pending',
        index,
        lateral,
        segment: store().segments[index]!,
        slop,
        start: p,
        fingers: [p, p],
        lastAngle: 0,
        angleDelta: 0,
      };
    };

    /** Segundo toque seguido en el mismo tramo. */
    const isDoubleTap = (index: number, at: number, p: Point): boolean => {
      const isDouble =
        lastTap?.index === index &&
        at - lastTap.at < DOUBLE_TAP_MS &&
        Math.hypot(p.x - lastTap.p.x, p.y - lastTap.p.y) < DOUBLE_TAP_REACH;
      lastTap = isDouble ? null : { index, at, p };
      return isDouble;
    };

    const startTwoFinger = (g: Gesture) => {
      const [a, b] = [...pointers.values()] as [Point, Point];
      // Con dos dedos manda el tramo que queda entre ellos
      const hit = g.mode === 'pending' ? pickColumn(midpoint(a, b)) : null;
      if (hit) {
        g.index = hit.index;
        store().selectSegment(hit.index);
      }
      g.mode = 'two-pending';
      setEditFeedback(null);
      g.segment = store().segments[g.index]!;
      g.fingers = [a, b];
      g.lastAngle = fingerAngle(a, b);
      g.angleDelta = 0;
    };

    const onPointerDown = (event: PointerEvent) => {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      // Botones HTML dentro de la escena (repetir tiro)
      if (event.target instanceof Element && event.target.closest('button'))
        return;
      const p = { x: event.clientX, y: event.clientY };
      const isTouch = event.pointerType !== 'mouse';
      claim(event);
      setTouching(true);

      if (gesture) {
        pointers.set(event.pointerId, p);
        const editing =
          gesture.mode === 'pending' ||
          gesture.mode === 'height' ||
          gesture.mode === 'edge' ||
          gesture.mode === 'shift';
        if (pointers.size === 2 && editing) {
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
          const hitDist = pickNear(p, MOBIUS_REACH)?.distance ?? Infinity;

          const rDist = ringDistance(p);
          const isRing = rDist <= RING_REACH && rDist <= Math.min(mDist, wDist);
          const isWeight =
            wDist <= WEIGHT_REACH && wDist <= mDist && wDist <= hitDist;

          if (isRing || isWeight) {
            pointers.set(event.pointerId, p);
            element.setPointerCapture(event.pointerId);
            gesture = {
              mode: isRing ? 'ring-pending' : 'weight-pending',
              index: 0,
              lateral: 'xStart',
              segment: store().segments[0]!,
              slop: isTouch ? TOUCH_SLOP : MOUSE_SLOP,
              start: p,
              fingers: [p, p],
              lastAngle: 0,
              angleDelta: 0,
            };
            return;
          }

          if (mDist <= MOBIUS_REACH && mDist <= hitDist + ORB_BIAS) {
            pointers.set(event.pointerId, p);
            element.setPointerCapture(event.pointerId);
            gesture = {
              mode: 'mobius-pending',
              index: 0,
              lateral: 'xStart',
              segment: store().segments[0]!,
              slop: isTouch ? TOUCH_SLOP : MOUSE_SLOP,
              start: p,
              fingers: [p, p],
              lastAngle: 0,
              angleDelta: 0,
            };
            return;
          }

          const hit = pickColumn(p);
          if (hit) {
            if (store().physicsOpen) store().setPhysicsOpen(false);
            pointers.set(event.pointerId, p);
            element.setPointerCapture(event.pointerId);
            startGesture(
              hit.index,
              hit.lateral,
              p,
              isTouch ? TOUCH_SLOP : MOUSE_SLOP
            );
            return;
          }
          emptyTapAt = p;
        } else if (pointers.size === 1) {
          // El primer dedo cayó fuera del puente: cuenta el punto medio
          const [first] = [...pointers.values()] as [Point];
          const hit = pickColumn(midpoint(first, p));
          if (hit) {
            pointers.set(event.pointerId, p);
            element.setPointerCapture(event.pointerId);
            startGesture(hit.index, hit.lateral, p, TOUCH_SLOP);
            startTwoFinger(gesture!);
            return;
          }
        }
      }

      pointers.set(event.pointerId, p);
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
          store().setPhysicsOpen(false);
        }
      }
      if (g.mode === 'slingshot') {
        const to = toWorld(p);
        if (!to) return;
        const level = getLevelByIndex(store().currentLevelIndex);
        const launchX = getLaunchX(level);
        const launchY = getLaunchY(level);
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
        const drop = getWeightAnchor(level).y - to.y;
        setPhysicsFeedback('gravity');
        store().setPhysics('gravity', weightDropToGravity(drop));
        return;
      }

      if (g.mode === 'ring-pending') {
        if (Math.hypot(p.x - g.start.x, p.y - g.start.y) >= g.slop) {
          g.mode = 'ring';
        }
      }
      if (g.mode === 'ring') {
        const to = toWorld(p);
        if (!to) return;
        const level = getLevelByIndex(store().currentLevelIndex);
        setPhysicsFeedback('restitution');
        store().setPhysics(
          'restitution',
          bounceToRestitution(to.y - getRingBase(level))
        );
        return;
      }

      if (g.mode === 'pending') {
        const axis = lockDrag(p.x - g.start.x, p.y - g.start.y, g.slop);
        g.mode =
          axis === 'edge' && g.lateral === 'x0' ? 'shift' : (axis ?? 'pending');
      }

      if (g.mode === 'height' || g.mode === 'edge' || g.mode === 'shift') {
        const from = toWorld(g.start);
        const to = toWorld(p);
        if (!from || !to) return;
        if (g.mode === 'height') {
          const y0 = THREE.MathUtils.clamp(
            g.segment.y0 + to.y - from.y,
            HEIGHT_SLIDER.min,
            HEIGHT_SLIDER.max
          );
          setEditFeedback({ index: g.index, field: 'y0' });
          store().setSegmentParam(g.index, 'y0', +y0.toFixed(2));
        } else if (g.lateral === 'x0') {
          setEditFeedback({ index: g.index, field: 'x0' });
          store().setSegmentOrigin(
            g.index,
            getOrigin(g.segment) + to.x - from.x
          );
        } else {
          setEditFeedback({ index: g.index, field: g.lateral });
          store().setSegmentBounds(
            g.index,
            g.lateral,
            g.segment[g.lateral] + to.x - from.x
          );
        }
        return;
      }

      if (pointers.size !== 2) return;
      const [a, b] = [...pointers.values()] as [Point, Point];
      const [a0, b0] = g.fingers;
      const spread =
        Math.hypot(b.x - a.x, b.y - a.y) - Math.hypot(b0.x - a0.x, b0.y - a0.y);
      const angle = fingerAngle(a, b);
      g.angleDelta += wrapAngle(angle - g.lastAngle);
      g.lastAngle = angle;

      if (g.mode === 'two-pending') {
        g.mode =
          lockTwoFinger(g.fingers, [a, b], g.angleDelta) ?? 'two-pending';
      }
      if (g.mode === 'pinch') {
        const { xStart, xEnd, y0 } = g.segment;
        const centre = (xStart + xEnd) / 2;
        const left = toScreen(centre - 0.5, y0);
        const right = toScreen(centre + 0.5, y0);
        const pxPerUnit = Math.hypot(right.x - left.x, right.y - left.y);
        setEditFeedback({ index: g.index, field: 'range' });
        store().setSegmentRange(
          g.index,
          ...pinchRange(g.segment, spread / pxPerUnit)
        );
        return;
      }

      const from = midpoint(a0, b0);
      const to = midpoint(a, b);
      let value: number | null = null;
      if (g.mode === 'rotate') value = rotateShape(g.segment, g.angleDelta);
      else if (g.mode === 'shape')
        value = slideParam(g.segment, 'a', from.y - to.y);
      else if (g.mode === 'stretch') value = stretchShape(g.segment, spread);
      else if (g.mode === 'second')
        value = slideParam(g.segment, 'b', to.x - from.x);
      if (value === null) return;
      const key = g.mode === 'second' ? 'b' : 'a';
      setEditFeedback({ index: g.index, field: key });
      store().setSegmentParam(g.index, key, value);
    };

    const onPointerEnd = (event: PointerEvent) => {
      if (!pointers.delete(event.pointerId)) return;
      claim(event);
      let changedKind: number | null = null;
      if (gesture) {
        if (gesture.mode !== 'pending') lastTap = null;
        if (event.type === 'pointerup' && canEdit()) {
          if (gesture.mode === 'pending') {
            const { index, start } = gesture;
            playClickSound(store().audioEnabled);
            if (isDoubleTap(index, event.timeStamp, start)) {
              const { allowedKinds } = getLevelByIndex(
                store().currentLevelIndex
              );
              const { kind } = store().segments[index]!;
              store().setSegmentKind(index, nextKind(allowedKinds, kind));
              changedKind = index;
            }
          } else if (gesture.mode === 'mobius-pending') {
            const state = store();
            const level = getLevelByIndex(state.currentLevelIndex);
            if (hasPhysicsControls(level)) {
              playClickSound(state.audioEnabled);
              state.setPhysicsOpen(!state.physicsOpen);
            }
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
            tapPhysics('gravity', event.timeStamp);
          } else if (gesture.mode === 'ring-pending') {
            tapPhysics('restitution', event.timeStamp);
          }
        } else if (gesture.mode === 'slingshot') {
          store().setSlingshotPull(null);
        }
        gesture.mode = 'done';
        setPhysicsFeedback(null);
        if (changedKind === null) setEditFeedback(null);
        else flashKind(changedKind);
        if (pointers.size === 0) {
          gesture = null;
          store().endSegmentGesture();
        }
      } else if (
        event.type === 'pointerup' &&
        emptyTapAt &&
        store().physicsOpen &&
        Math.hypot(event.clientX - emptyTapAt.x, event.clientY - emptyTapAt.y) <
          8
      ) {
        store().setPhysicsOpen(false);
      }
      if (pointers.size === 0) {
        setTouching(false);
        emptyTapAt = null;
      }
    };

    const onWheel = (event: WheelEvent) => {
      if (gesture || !canEdit()) return;
      const hit = pickNear({ x: event.clientX, y: event.clientY }, MOUSE_REACH);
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
    // Drags can be released over the HUD, so ends are watched globally.
    window.addEventListener('pointerup', onPointerEnd, capture);
    window.addEventListener('pointercancel', onPointerEnd, capture);
    element.addEventListener('wheel', onWheel, {
      capture: true,
      passive: false,
    });
    return () => {
      element.removeEventListener('pointerdown', onPointerDown, capture);
      element.removeEventListener('pointermove', onPointerMove, capture);
      window.removeEventListener('pointerup', onPointerEnd, capture);
      window.removeEventListener('pointercancel', onPointerEnd, capture);
      element.removeEventListener('wheel', onWheel, capture);
      if (gesture) store().endSegmentGesture();
      setEditFeedback(null);
      setPhysicsFeedback(null);
      setTouching(false);
    };
  }, [camera, connected, gl]);

  return null;
}
