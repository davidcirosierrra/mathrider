import {
  bounceVector,
  gravityVector,
  launchVector,
  type RunPhysics,
} from '../../core/physicsControls';
import { VectorFormula } from './VectorFormula';

/** Tiro, gravedad y rebote de una jugada, en una línea. */
export function PhysicsVectors({ launch }: { launch: RunPhysics }) {
  return (
    <p className="flex flex-wrap gap-x-5 short:gap-x-4">
      <span className="text-cyan-200">
        <VectorFormula name="v" vector={launchVector(launch)} />
      </span>
      <span className="text-orange-300">
        <VectorFormula name="g" vector={gravityVector(launch.gravity)} />
      </span>
      <span className="text-cyan-200">
        <VectorFormula name="r" vector={bounceVector(launch.restitution)} />
      </span>
    </p>
  );
}
