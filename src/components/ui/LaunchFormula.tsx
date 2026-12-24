import { launchVector, type LaunchSpec } from '../../core/physicsControls';

/** El tiro en forma exponencial: v = 7.6·e^(−0.05πi). */
export function LaunchFormula({ launch }: { launch: LaunchSpec }) {
  const { modulus, exponent } = launchVector(launch);
  return (
    <span className="italic" style={{ fontFamily: 'var(--font-math)' }}>
      v = {modulus}·e
      <sup className="ml-px text-[0.75em] leading-none">{exponent}</sup>
    </span>
  );
}
