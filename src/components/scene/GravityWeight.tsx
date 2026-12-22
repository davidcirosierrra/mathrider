import { Html, Line } from '@react-three/drei';
import { getLaunchX } from '../../core/launchPad';
import { getLevelByIndex } from '../../core/levels';
import { gravityToWeightDrop } from '../../core/physicsControls';
import { useGameStore } from '../../store/gameStore';

export function GravityWeight() {
  const currentLevelIndex = useGameStore((s) => s.currentLevelIndex);
  const gravity = useGameStore((s) => s.gravity);
  const physicsOpen = useGameStore((s) => s.physicsOpen);
  const status = useGameStore((s) => s.status);

  if (!physicsOpen || status === 'running' || status === 'won') return null;

  const level = getLevelByIndex(currentLevelIndex);
  const anchorX = getLaunchX(level);
  const anchorY = level.startY - 0.28;
  const drop = gravityToWeightDrop(gravity);
  const weightY = anchorY - drop;

  return (
    <group>
      <Line
        points={[
          [anchorX, anchorY, 0],
          [anchorX, weightY + 0.28, 0],
        ]}
        color="#d97706"
        lineWidth={3}
      />

      {/* Hanging plumb weight */}
      <group position={[anchorX, weightY, 0]}>
        <mesh position={[0, 0.26, 0]}>
          <torusGeometry args={[0.1, 0.03, 10, 20]} />
          <meshStandardMaterial color="#fbbf24" metalness={0.75} roughness={0.3} />
        </mesh>
        <mesh castShadow>
          <cylinderGeometry args={[0.24, 0.3, 0.42, 16]} />
          <meshStandardMaterial color="#78350f" metalness={0.65} roughness={0.38} />
        </mesh>
        <mesh position={[0, -0.32, 0]} rotation={[Math.PI, 0, 0]}>
          <coneGeometry args={[0.28, 0.24, 16]} />
          <meshStandardMaterial color="#b45309" metalness={0.7} roughness={0.35} />
        </mesh>

        <Html position={[0.62, 0, 0]} center style={{ pointerEvents: 'none' }}>
          <div className="whitespace-nowrap border border-amber-400/70 bg-black/75 px-1.5 py-0.5 font-mono text-[10px] font-bold text-yellow-300 shadow">
            g = {gravity.toFixed(1)}
          </div>
        </Html>
      </group>
    </group>
  );
}
