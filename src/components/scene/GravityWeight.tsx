import { Line } from '@react-three/drei';
import { getWeightAnchor } from '../../core/launchPad';
import type { LevelDef } from '../../core/levels';
import {
  gravityToWeightDrop,
  hasGravityControl,
} from '../../core/physicsControls';
import { useCurrentLevel, useGameStore } from '../../store/gameStore';

/** Pesa de la fase en juego, si la tiene. */
export function GravityWeight() {
  const gravity = useGameStore((s) => s.gravity);

  const level = useCurrentLevel();
  if (!hasGravityControl(level)) return null;
  return <WeightVisual level={level} gravity={gravity} />;
}

/** Pesa que cuelga del plato de salida: bajarla da más gravedad. */
export function WeightVisual({
  level,
  gravity,
}: {
  level: LevelDef;
  gravity: number;
}) {
  const { x: anchorX, y: anchorY } = getWeightAnchor(level);
  const weightY = anchorY - gravityToWeightDrop(gravity);

  return (
    <group>
      <Line
        points={[
          [anchorX, anchorY, 0],
          [anchorX, weightY + 0.28, 0],
        ]}
        color="#d97706"
        lineWidth={3.5}
      />

      {/* Hanging plumb weight */}
      <group position={[anchorX, weightY, 0]}>
        <mesh position={[0, 0.26, 0]}>
          <torusGeometry args={[0.1, 0.03, 10, 20]} />
          <meshStandardMaterial
            color="#fbbf24"
            metalness={0.75}
            roughness={0.3}
          />
        </mesh>
        <mesh castShadow>
          <cylinderGeometry args={[0.24, 0.3, 0.42, 16]} />
          <meshStandardMaterial
            color="#f59e0b"
            emissive="#92400e"
            emissiveIntensity={0.6}
            metalness={0.3}
            roughness={0.45}
          />
        </mesh>
        <mesh position={[0, -0.32, 0]} rotation={[Math.PI, 0, 0]}>
          <coneGeometry args={[0.28, 0.24, 16]} />
          <meshStandardMaterial
            color="#fbbf24"
            emissive="#92400e"
            emissiveIntensity={0.6}
            metalness={0.3}
            roughness={0.45}
          />
        </mesh>
      </group>
    </group>
  );
}
