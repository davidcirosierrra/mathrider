import { Line } from '@react-three/drei';
import { getLaunchX, getRingBase } from '../../core/launchPad';
import type { LevelDef } from '../../core/levels';
import {
  MAX_RESTITUTION,
  restitutionToBounce,
} from '../../core/physicsControls';
import { useCurrentLevel, useGameStore } from '../../store/gameStore';

/** Aro de la fase en juego, mientras se ajusta el rebote. */
export function BounceRing() {
  const isOpen = useGameStore((s) => s.physicsOpen && s.status === 'idle');
  const restitution = useGameStore((s) => s.restitution);
  const level = useCurrentLevel();
  if (!isOpen) return null;
  return <RingVisual level={level} restitution={restitution} />;
}

/** Aro que marca hasta dónde bota Möbius; subirlo o bajarlo cambia el rebote. */
export function RingVisual({
  level,
  restitution,
}: {
  level: LevelDef;
  restitution: number;
}) {
  const x = getLaunchX(level);
  const base = getRingBase(level);
  const top = base + restitutionToBounce(MAX_RESTITUTION);

  return (
    <group>
      <Line
        points={[
          [x, base, 0],
          [x, top, 0],
        ]}
        color="#67e8f9"
        lineWidth={2}
        dashed
        dashSize={0.12}
        gapSize={0.1}
        transparent
        opacity={0.6}
      />
      <mesh
        position={[x, base + restitutionToBounce(restitution), 0]}
        rotation={[Math.PI / 2.6, 0, 0]}
      >
        <torusGeometry args={[0.42, 0.07, 12, 36]} />
        <meshBasicMaterial color="#67e8f9" toneMapped={false} />
      </mesh>
    </group>
  );
}
