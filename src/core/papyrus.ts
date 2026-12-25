/**
 * Cortes del papiro de cada fase. Un corte es una lista de desvíos de -1 a 1
 * repartidos de arriba abajo; los dos fragmentos que se tocan comparten el suyo
 * y por eso encajan, en la escena y en el marcador.
 */
export type Tear = number[];

const TEAR_POINTS = 15;
/** Los bordes de fuera están gastados, no rasgados. */
const WORN_EDGE = 0.35;

/** Número fijo entre 0 y 1 para cada semilla: un papiro se ve siempre igual. */
export function scatter(seed: number): number {
  const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return value - Math.floor(value);
}

function getTear(levelNumber: number, cut: number, depth: number): Tear {
  const seed = levelNumber * 53 + cut * 17;
  // Una onda ancha y mellas encima: solo con dientes parece una sierra
  const phase = scatter(seed) * Math.PI * 2;
  const waves = 1.2 + scatter(seed + 0.5) * 0.8;
  return Array.from({ length: TEAR_POINTS }, (_, i) => {
    const wave = Math.sin(phase + (waves * Math.PI * 2 * i) / TEAR_POINTS);
    const nick = scatter(seed + i + 1) * 2 - 1;
    return (0.6 * wave + 0.4 * nick) * depth;
  });
}

/** Bordes izquierdo y derecho del fragmento `index` de `count`. */
export function getTears(
  levelNumber: number,
  index: number,
  count: number
): { left: Tear; right: Tear } {
  const at = (cut: number) =>
    getTear(levelNumber, cut, cut === 0 || cut === count ? WORN_EDGE : 1);
  return { left: at(index), right: at(index + 1) };
}
