import type { ExponentialVector } from '../../core/physicsControls';

/** Un vector en forma exponencial: v = 7.6·e^(−0.05πi). */
export function VectorFormula({
  name,
  vector: { modulus, exponent },
  isLarge = false,
}: {
  name: string;
  vector: ExponentialVector;
  /** Para leer el exponente mientras se mueve el dedo. */
  isLarge?: boolean;
}) {
  return (
    <span
      className={`whitespace-nowrap italic ${isLarge ? 'text-xl' : ''}`}
      style={{ fontFamily: 'var(--font-math)' }}
    >
      {name} = {modulus}·e
      <sup className="ml-px text-[0.75em] leading-none">{exponent}</sup>
    </span>
  );
}
