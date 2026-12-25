import { clamp } from './math';

/** Velocidades en altos de pantalla por segundo, para que duren igual en todas. */
const READING = 0.035;
const CRUISE = 0.32;
const FAST = 0.8;
/** A qué distancia del centro, en altos de pantalla, se lee y ya no se lee. */
const READING_ZONE = 0.07;
const CRUISE_ZONE = 0.45;

/**
 * Ritmo de los créditos: casi se paran con una ecuación en el centro y
 * aceleran entre una y otra. `distance` es lo que le falta o le sobra a la más
 * cercana, en altos de pantalla.
 */
export function getCreditsSpeed(distance: number, isFast: boolean): number {
  if (isFast) return FAST;
  const t = clamp(
    (Math.abs(distance) - READING_ZONE) / (CRUISE_ZONE - READING_ZONE),
    0,
    1
  );
  return READING + (CRUISE - READING) * t * t * (3 - 2 * t);
}
