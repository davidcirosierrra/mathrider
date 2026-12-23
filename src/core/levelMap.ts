import { clamp } from './math';

/** Menos que esto y dos fases vecinas no se aciertan con el dedo. */
const MIN_SPACING = 56;
const EDGE = 44;
const MAX_AMPLITUDE = 110;
/** Fases por onda: dos arriba y dos abajo, o sea, un mundo en cada cresta. */
const LEVELS_PER_WAVE = 4;
const SAMPLES_PER_LEVEL = 24;

export interface LevelMapSize {
  width: number;
  height: number;
  /** Zona tapada por la cámara: la curva pasa por debajo; las fases, no. */
  insetLeft: number;
  insetRight: number;
}

export interface LevelMapPoint {
  x: number;
  y: number;
  /** Cuánto de la curva se lleva recorrido hasta aquí, de 0 a 1. */
  distance: number;
}

export interface LevelMapLayout {
  /** Mayor que el de la pantalla si las fases no caben: el mapa se desliza. */
  width: number;
  path: string;
  points: LevelMapPoint[];
}

/** Reparte las fases sobre una onda que cruza la pantalla de lado a lado. */
export function layoutLevelMap(
  count: number,
  { width, height, insetLeft, insetRight }: LevelMapSize
): LevelMapLayout {
  const gaps = Math.max(1, count - 1);
  const margins = insetLeft + insetRight + 2 * EDGE;
  const spacing = Math.max(MIN_SPACING, (width - margins) / gaps);
  const mapWidth = margins + spacing * gaps;
  const firstX = insetLeft + EDGE;
  const amplitude = Math.min(height * 0.32, MAX_AMPLITUDE);

  const heightAt = (x: number) => {
    const waves = (x - firstX) / spacing / LEVELS_PER_WAVE;
    return height / 2 - amplitude * Math.sin(2 * Math.PI * waves + Math.PI / 4);
  };

  const samples = Math.ceil(mapWidth / spacing) * SAMPLES_PER_LEVEL;
  const curve = Array.from({ length: samples + 1 }, (_, i) => {
    const x = (i / samples) * mapWidth;
    return { x, y: heightAt(x) };
  });

  const lengths = [0];
  for (const [i, { x, y }] of curve.entries()) {
    const next = curve[i + 1];
    if (next) {
      lengths.push((lengths[i] ?? 0) + Math.hypot(next.x - x, next.y - y));
    }
  }
  const total = lengths.at(-1) ?? 0;

  const distanceAt = (x: number) => {
    const position = clamp((x / mapWidth) * samples, 0, samples);
    const index = Math.floor(position);
    const from = lengths[index] ?? 0;
    const to = lengths[index + 1] ?? from;
    return total > 0 ? (from + (to - from) * (position - index)) / total : 0;
  };

  return {
    width: mapWidth,
    path: curve
      .map(
        ({ x, y }, i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`
      )
      .join(' '),
    points: Array.from({ length: count }, (_, i) => {
      const x = firstX + i * spacing;
      return { x, y: heightAt(x), distance: distanceAt(x) };
    }),
  };
}
