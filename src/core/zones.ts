import { MOBIUS_RADIUS } from './launchPad';
import { findEvaluatedAt, type EvaluatedSegment } from './piecewise';
import { PHYSICS_STEP } from './run';

export type ZoneKind = 'sticky' | 'boost';

/** Franja fija de la fase: actúa sobre el puente que pase por ella. */
export interface ZoneDef {
  kind: ZoneKind;
  xStart: number;
  xEnd: number;
}

const BOOST_ACCELERATION = 18;
const MAX_BOOST_SPEED = 13;
/** Fracción de velocidad que se pierde por segundo en la resina. */
const STICKY_DRAG = 0.7;
/** Separación hasta la que la bola cuenta como apoyada. */
const CONTACT_GAP = 0.12;
/** La resina también atrapa a la que pasa rozando. */
const STICKY_GAP = 0.35;
const SLOPE_STEP = 0.01;

export interface BallMotion {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

interface Contact {
  x: number;
  gap: number;
  /** Tangente unitaria del puente hacia la derecha. */
  tx: number;
  ty: number;
}

function findContact(
  bridge: EvaluatedSegment[],
  { x, y }: BallMotion
): Contact | null {
  let footX = x;
  let contact: Contact | null = null;
  // El punto de apoyo no está justo debajo si hay pendiente: se va afinando
  for (let i = 0; i < 4; i++) {
    const item = findEvaluatedAt(bridge, footX);
    const height = item?.evaluate(footX) ?? null;
    if (!item || height === null) return null;
    // Del mismo tramo: con el vecino, un escalón parecería una cuesta vertical
    const ahead = item.evaluate(footX + SLOPE_STEP);
    const behind = item.evaluate(footX - SLOPE_STEP);
    const slope =
      ((ahead ?? height) - (behind ?? height)) /
      ((ahead === null ? 0 : SLOPE_STEP) + (behind === null ? 0 : SLOPE_STEP) ||
        1);
    const length = Math.hypot(1, slope);
    const [tx, ty] = [1 / length, slope / length];
    const distance = (x - footX) * -ty + (y - height) * tx;
    // Hasta el punto y no hasta su tangente: pasado el final de una rampa, la
    // bola sigue sobre la tangente pero ya va por el aire
    const reach = Math.hypot(x - footX, y - height) * Math.sign(distance);
    contact = { x: footX, gap: reach - MOBIUS_RADIUS, tx, ty };
    footX = x + distance * ty;
  }
  return contact;
}

/**
 * Velocidad de la bola tras un paso en una zona, o null si no le afecta. Va en
 * los pasos de física, antes de cada uno.
 */
export function applyZones(
  zones: ZoneDef[] | undefined,
  bridge: EvaluatedSegment[],
  ball: BallMotion
): { vx: number; vy: number } | null {
  if (!zones || zones.length === 0) return null;
  const contact = findContact(bridge, ball);
  if (!contact || contact.gap < -MOBIUS_RADIUS) return null;
  const zone = zones.find(
    ({ xStart, xEnd }) => contact.x >= xStart && contact.x <= xEnd
  );
  if (!zone) return null;

  const { gap, tx, ty } = contact;
  const along = ball.vx * tx + ball.vy * ty;
  const away = ball.vy * tx - ball.vx * ty;

  if (zone.kind === 'boost') {
    if (gap > CONTACT_GAP || along >= MAX_BOOST_SPEED) return null;
    const gain = Math.min(
      BOOST_ACCELERATION * PHYSICS_STEP,
      MAX_BOOST_SPEED - along
    );
    return { vx: ball.vx + gain * tx, vy: ball.vy + gain * ty };
  }

  if (gap > STICKY_GAP) return null;
  const slowed = along * (1 - STICKY_DRAG * PHYSICS_STEP);
  // Nunca se despega, y si está en el aire vuelve al puente
  const pull = gap > 0 ? -Math.min(4, (gap * 0.25) / PHYSICS_STEP) : 0;
  const normal = Math.min(away, pull);
  return { vx: slowed * tx - normal * ty, vy: slowed * ty + normal * tx };
}
