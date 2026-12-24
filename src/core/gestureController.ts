import {
  fingerAngle,
  lockDrag,
  lockTwoFinger,
  MOUSE_SLOP,
  pinchRange,
  rotateShape,
  rotationKey,
  slideParam,
  stretchShape,
  TOUCH_SLOP,
  wrapAngle,
  type Point,
  type TwoFingerMode,
} from './gestures';
import {
  pickColumn,
  pickNear,
  pickTarget,
  type GestureScene,
  type GestureView,
  type Lateral,
  type SegmentHit,
} from './gestureTargets';
import {
  getLaunchX,
  getLaunchY,
  getRingBase,
  getWeightAnchor,
} from './launchPad';
import {
  bounceToRestitution,
  hasPhysicsControls,
  MAX_PULL_DIST,
  pullToLaunch,
  weightDropToGravity,
} from './physicsControls';
import {
  clampFrom,
  getOrigin,
  HEIGHT_SLIDER,
  nextKind,
  recentre,
  type SegmentDef,
  type SegmentKind,
} from './piecewise';

const DOUBLE_TAP_MS = 320;
const DOUBLE_TAP_REACH = 32;
/** Lo que puede moverse un toque fuera del puente y seguir siendo un toque. */
const EMPTY_TAP_SLOP = 8;
const MOUSE_REACH = 12;
/** El orbe se puede llevar un poco hacia delante, que es como cancelar. */
const MAX_FORWARD_PULL = 0.15;
const WHEEL_ANGLE = 0.06;
const WHEEL_WIDTH = 0.3;

type PhysicsKey = 'gravity' | 'restitution';
type EditedField = 'y0' | 'x0' | 'a' | 'b' | 'xStart' | 'xEnd' | 'range';

/** Lo que los gestos leen y cambian de la partida. */
export interface GestureGame extends GestureScene {
  /** Ni durante el tiro ni tras ganar. */
  canEdit: boolean;
  slingshotPull: { dx: number; dy: number } | null;
  selectSegment: (index: number) => void;
  beginSegmentGesture: () => void;
  endSegmentGesture: () => void;
  setSegmentKind: (index: number, kind: SegmentKind) => void;
  setSegmentHeight: (index: number, value: number) => void;
  /** Con `from`, la forma se calcula desde ese tramo y no desde el actual. */
  setSegmentShape: (
    index: number,
    key: 'a' | 'b',
    value: number,
    from?: SegmentDef
  ) => void;
  setSegmentOrigin: (index: number, origin: number) => void;
  setSegmentBounds: (
    index: number,
    edge: 'xStart' | 'xEnd',
    value: number
  ) => void;
  setSegmentRange: (index: number, xStart: number, xEnd: number) => void;
  setPhysics: (key: PhysicsKey, value: number) => void;
  setPhysicsOpen: (open: boolean) => void;
  setSlingshotPull: (pull: { dx: number; dy: number } | null) => void;
  setLaunch: (speed: number, angle: number) => void;
  startRun: () => void;
}

/** Lo que se enseña u oye mientras se edita. */
export interface GestureFeedback {
  setEdit: (edit: { index: number; field: EditedField } | null) => void;
  setPhysics: (key: PhysicsKey | null) => void;
  setTouching: (isTouching: boolean) => void;
  flashKind: (index: number) => void;
  playClick: () => void;
  playLaunch: () => void;
}

export interface PointerInput {
  id: number;
  p: Point;
  isTouch: boolean;
  /** Milisegundos, solo para comparar. */
  at: number;
}

type Gesture =
  /** Un dedo sobre un tramo; `axis` es null hasta que se decide hacia dónde va. */
  | {
      type: 'segment';
      axis: 'height' | 'edge' | null;
      index: number;
      lateral: Lateral;
      segment: SegmentDef;
      start: Point;
      slop: number;
    }
  | {
      type: 'two-fingers';
      mode: TwoFingerMode | null;
      index: number;
      segment: SegmentDef;
      fingers: [Point, Point];
      lastAngle: number;
      angleDelta: number;
    }
  | { type: 'orb'; isDragging: boolean; start: Point; slop: number }
  | {
      type: 'physics';
      key: PhysicsKey;
      isDragging: boolean;
      start: Point;
      slop: number;
    }
  /** Terminado, pero aún queda algún dedo en la pantalla. */
  | { type: 'done' };

const midpoint = (a: Point, b: Point): Point => ({
  x: (a.x + b.x) / 2,
  y: (a.y + b.y) / 2,
});

const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

/**
 * Máquina de estados de los gestos. No sabe de DOM, React ni Three.js: recibe
 * punteros en píxeles y llama a la partida.
 */
export function createGestureController({
  getGame,
  view,
  feedback,
}: {
  getGame: () => GestureGame;
  view: GestureView;
  feedback: GestureFeedback;
}) {
  const pointers = new Map<number, Point>();
  let gesture: Gesture | null = null;
  let lastTap: { index: number; at: number; p: Point } | null = null;
  let lastPhysicsTap: { key: PhysicsKey; at: number } | null = null;
  /** Toque fuera de todo: solo sirve para cerrar la física. */
  let emptyTapAt: Point | null = null;

  const twoPointers = (): [Point, Point] | null => {
    const [a, b] = [...pointers.values()];
    return a && b && pointers.size === 2 ? [a, b] : null;
  };

  function startSegment(hit: SegmentHit, p: Point, slop: number) {
    getGame().selectSegment(hit.index);
    getGame().beginSegmentGesture();
    gesture = {
      type: 'segment',
      axis: null,
      ...hit,
      segment: getGame().segments[hit.index]!,
      start: p,
      slop,
    };
  }

  function startTwoFingers(index: number, fingers: [Point, Point]) {
    getGame().selectSegment(index);
    feedback.setEdit(null);
    gesture = {
      type: 'two-fingers',
      mode: null,
      index,
      segment: getGame().segments[index]!,
      fingers,
      lastAngle: fingerAngle(...fingers),
      angleDelta: 0,
    };
  }

  /** Devuelve si empieza un gesto con este puntero, que hay que capturar. */
  function pointerDown({ id, p, isTouch }: PointerInput): boolean {
    feedback.setTouching(true);
    const isFirst = pointers.size === 0;
    pointers.set(id, p);
    const fingers = twoPointers();

    if (gesture) {
      if (pointers.size > 2) gesture = { type: 'done' };
      else if (fingers && gesture.type === 'segment') {
        // Si aún no se ha movido, manda el tramo que queda entre los dos dedos
        const hit =
          gesture.axis === null
            ? pickColumn(view, getGame(), midpoint(...fingers))
            : null;
        startTwoFingers(hit?.index ?? gesture.index, fingers);
      }
      return false;
    }

    if (!getGame().canEdit) return false;

    if (fingers) {
      // El primer dedo cayó fuera del puente: cuenta el punto medio
      const hit = pickColumn(view, getGame(), midpoint(...fingers));
      if (!hit) return false;
      getGame().beginSegmentGesture();
      startTwoFingers(hit.index, fingers);
      return true;
    }
    if (!isFirst) return false;

    const target = pickTarget(view, getGame(), p);
    const slop = isTouch ? TOUCH_SLOP : MOUSE_SLOP;
    if (!target) {
      emptyTapAt = p;
      return false;
    }
    if (target.type === 'segment') {
      if (getGame().physicsOpen) getGame().setPhysicsOpen(false);
      startSegment(target, p, slop);
    } else {
      gesture = { ...target, isDragging: false, start: p, slop };
    }
    return true;
  }

  function pullOrb(to: Point) {
    const { level, setSlingshotPull } = getGame();
    let dx = Math.min(MAX_FORWARD_PULL, to.x - getLaunchX(level));
    let dy = to.y - getLaunchY(level);
    const length = Math.hypot(dx, dy);
    if (length > MAX_PULL_DIST) {
      dx *= MAX_PULL_DIST / length;
      dy *= MAX_PULL_DIST / length;
    }
    setSlingshotPull({ dx, dy });
  }

  function dragPhysics(key: PhysicsKey, to: Point) {
    const { level, setPhysics } = getGame();
    feedback.setPhysics(key);
    setPhysics(
      key,
      key === 'gravity'
        ? weightDropToGravity(getWeightAnchor(level).y - to.y)
        : bounceToRestitution(to.y - getRingBase(level))
    );
  }

  function dragSegment(g: Extract<Gesture, { type: 'segment' }>, p: Point) {
    g.axis ??= lockDrag(p.x - g.start.x, p.y - g.start.y, g.slop);
    if (!g.axis) return;
    const from = view.toWorld(g.start);
    const to = view.toWorld(p);
    if (!from || !to) return;

    const { index, segment, lateral } = g;
    const game = getGame();
    if (g.axis === 'height') {
      const y0 = clampFrom(
        segment.y0 + to.y - from.y,
        segment.y0,
        HEIGHT_SLIDER
      );
      feedback.setEdit({ index, field: 'y0' });
      game.setSegmentHeight(index, +y0.toFixed(2));
      return;
    }
    const dx = to.x - from.x;
    feedback.setEdit({ index, field: lateral });
    if (lateral === 'x0') game.setSegmentOrigin(index, getOrigin(segment) + dx);
    else game.setSegmentBounds(index, lateral, segment[lateral] + dx);
  }

  function dragTwoFingers(
    g: Extract<Gesture, { type: 'two-fingers' }>,
    fingers: [Point, Point]
  ) {
    const angle = fingerAngle(...fingers);
    g.angleDelta += wrapAngle(angle - g.lastAngle);
    g.lastAngle = angle;
    g.mode ??= lockTwoFinger(g.fingers, fingers, g.angleDelta);
    if (!g.mode) return;

    const { index, segment } = g;
    const game = getGame();
    const spread = distance(...fingers) - distance(...g.fingers);
    if (g.mode === 'pinch') {
      const centre = (segment.xStart + segment.xEnd) / 2;
      const pxPerUnit = distance(
        view.toScreen(centre - 0.5, segment.y0),
        view.toScreen(centre + 0.5, segment.y0)
      );
      feedback.setEdit({ index, field: 'range' });
      game.setSegmentRange(index, ...pinchRange(segment, spread / pxPerUnit));
      return;
    }

    const from = midpoint(...g.fingers);
    const to = midpoint(...fingers);
    // La inclinación de la parábola se mide en el centro, que es donde gira
    const centred = recentre(segment);
    let key: 'a' | 'b' = 'a';
    let value: number | null;
    switch (g.mode) {
      case 'rotate':
        key = rotationKey(segment);
        value = rotateShape(centred, g.angleDelta);
        break;
      case 'stretch':
        value = stretchShape(centred, spread);
        break;
      case 'shape':
        value = slideParam(centred, 'a', from.y - to.y);
        break;
      case 'second':
        key = 'b';
        value = slideParam(centred, 'b', to.x - from.x);
    }
    if (value === null) return;
    feedback.setEdit({ index, field: key });
    // Desde el tramo de partida: deshacer el giro lo deja como estaba
    game.setSegmentShape(index, key, value, segment);
  }

  /** Devuelve si el movimiento es de un gesto. */
  function pointerMove({ id, p }: Pick<PointerInput, 'id' | 'p'>): boolean {
    if (!pointers.has(id)) return false;
    pointers.set(id, p);
    if (!gesture) return false;
    if (!getGame().canEdit) gesture = { type: 'done' };

    if (gesture.type === 'segment') dragSegment(gesture, p);
    else if (gesture.type === 'two-fingers') {
      const fingers = twoPointers();
      if (fingers) dragTwoFingers(gesture, fingers);
    } else if (gesture.type !== 'done') {
      if (!gesture.isDragging && distance(p, gesture.start) >= gesture.slop) {
        gesture.isDragging = true;
        if (gesture.type === 'orb') getGame().setPhysicsOpen(false);
      }
      const to = gesture.isDragging ? view.toWorld(p) : null;
      if (to && gesture.type === 'orb') pullOrb(to);
      else if (to && gesture.type === 'physics') dragPhysics(gesture.key, to);
    }
    return true;
  }

  function releaseOrb(isDragging: boolean) {
    const game = getGame();
    if (!isDragging) {
      if (!hasPhysicsControls(game.level)) return;
      feedback.playClick();
      game.setPhysicsOpen(!game.physicsOpen);
      return;
    }
    const pull = game.slingshotPull;
    game.setSlingshotPull(null);
    const launch = pull && pullToLaunch(pull.dx, pull.dy);
    if (!launch) return;
    game.setLaunch(launch.speed, launch.angle);
    feedback.playLaunch();
    game.startRun();
  }

  /** Doble toque en la pesa o el aro: vuelve al valor de la fase. */
  function tapPhysics(key: PhysicsKey, at: number) {
    const isDouble =
      lastPhysicsTap?.key === key && at - lastPhysicsTap.at < DOUBLE_TAP_MS;
    lastPhysicsTap = isDouble ? null : { key, at };
    if (!isDouble) return;
    feedback.playClick();
    const { level, setPhysics } = getGame();
    setPhysics(key, level.defaultPhysics[key]);
  }

  /** Doble toque en un tramo: siguiente función. Devuelve si ha cambiado. */
  function tapSegment(index: number, at: number, p: Point): boolean {
    feedback.playClick();
    const isDouble =
      lastTap?.index === index &&
      at - lastTap.at < DOUBLE_TAP_MS &&
      distance(p, lastTap.p) < DOUBLE_TAP_REACH;
    lastTap = isDouble ? null : { index, at, p };
    if (!isDouble) return false;
    const { level, segments, setSegmentKind } = getGame();
    setSegmentKind(index, nextKind(level.allowedKinds, segments[index]!.kind));
    return true;
  }

  function finish(g: Gesture, at: number, isCancelled: boolean) {
    const isTap = g.type === 'segment' && g.axis === null;
    if (!isTap) lastTap = null;
    let changedKind: number | null = null;

    if (isCancelled || !getGame().canEdit) {
      if (g.type === 'orb') getGame().setSlingshotPull(null);
    } else if (isTap) {
      if (tapSegment(g.index, at, g.start)) changedKind = g.index;
    } else if (g.type === 'orb') {
      releaseOrb(g.isDragging);
    } else if (g.type === 'physics' && !g.isDragging) {
      tapPhysics(g.key, at);
    }

    feedback.setPhysics(null);
    if (changedKind === null) feedback.setEdit(null);
    else feedback.flashKind(changedKind);
  }

  /** Devuelve si el puntero era de la escena. */
  function pointerEnd(
    { id, p, at }: Omit<PointerInput, 'isTouch'>,
    isCancelled = false
  ): boolean {
    if (!pointers.delete(id)) return false;

    if (gesture) {
      finish(gesture, at, isCancelled);
      gesture = { type: 'done' };
      if (pointers.size === 0) {
        gesture = null;
        getGame().endSegmentGesture();
      }
    } else if (
      !isCancelled &&
      emptyTapAt &&
      getGame().physicsOpen &&
      distance(p, emptyTapAt) < EMPTY_TAP_SLOP
    ) {
      getGame().setPhysicsOpen(false);
    }

    if (pointers.size === 0) {
      feedback.setTouching(false);
      emptyTapAt = null;
    }
    return true;
  }

  /** Rueda: ancho del tramo; con Shift, su forma. Devuelve si la usa. */
  function wheel(p: Point, step: number, isShape: boolean): boolean {
    const game = getGame();
    if (gesture || !game.canEdit) return false;
    const hit = pickNear(view, game, p, MOUSE_REACH);
    if (!hit) return false;
    const segment = game.segments[hit.index]!;
    game.selectSegment(hit.index);
    if (isShape) {
      const value = rotateShape(recentre(segment), step * WHEEL_ANGLE);
      if (value !== null) {
        game.setSegmentShape(hit.index, rotationKey(segment), value);
      }
    } else {
      game.setSegmentRange(
        hit.index,
        ...pinchRange(segment, step * WHEEL_WIDTH)
      );
    }
    return true;
  }

  function dispose() {
    if (gesture) getGame().endSegmentGesture();
    gesture = null;
    pointers.clear();
    feedback.setEdit(null);
    feedback.setPhysics(null);
    feedback.setTouching(false);
  }

  return { pointerDown, pointerMove, pointerEnd, wheel, dispose };
}
