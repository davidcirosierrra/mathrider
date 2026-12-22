import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { BallCollider, RigidBody } from '@react-three/rapier';
import * as THREE from 'three';
import { getLevelByIndex } from '../../core/levels';
import { useGameStore } from '../../store/gameStore';
import { playRelicSound } from '../../utils/sound';

function GoldenRelic({
  position,
  collected,
  onCollect,
}: {
  position: [number, number];
  collected: boolean;
  onCollect: () => void;
}) {
  const meshRef = useRef<THREE.Group | null>(null);

  useFrame((state, delta) => {
    if (!meshRef.current || collected) return;
    meshRef.current.rotation.y += delta * 2.1;
    meshRef.current.position.y =
      Math.sin(state.clock.elapsedTime * 3.2 + position[0]) * 0.1;
  });

  if (collected) return null;

  return (
    <RigidBody
      type="fixed"
      position={[position[0], position[1], 0]}
      colliders={false}
      sensor
      onIntersectionEnter={onCollect}
    >
      <BallCollider args={[0.55]} sensor />
      <group ref={meshRef}>
        <mesh castShadow>
          <octahedronGeometry args={[0.32, 0]} />
          <meshStandardMaterial
            color="#fbbf24"
            emissive="#f59e0b"
            emissiveIntensity={0.65}
            metalness={0.35}
            roughness={0.25}
          />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.42, 0.035, 8, 24]} />
          <meshStandardMaterial
            color="#fde047"
            emissive="#f59e0b"
            emissiveIntensity={0.45}
            metalness={0.4}
            roughness={0.3}
          />
        </mesh>
      </group>
    </RigidBody>
  );
}

export function Collectibles() {
  const currentLevelIndex = useGameStore((s) => s.currentLevelIndex);
  const collectedRelics = useGameStore((s) => s.collectedRelics);
  const status = useGameStore((s) => s.status);
  const audioEnabled = useGameStore((s) => s.audioEnabled);
  const collectRelic = useGameStore((s) => s.collectRelic);

  const level = getLevelByIndex(currentLevelIndex);

  return (
    <group>
      {level.collectibles.map((pos, idx) => (
        <GoldenRelic
          key={`${level.id}-relic-${idx}`}
          position={pos}
          collected={Boolean(collectedRelics[idx])}
          onCollect={() => {
            if (status === 'running' && !collectedRelics[idx]) {
              collectRelic(idx);
              playRelicSound(audioEnabled);
            }
          }}
        />
      ))}
    </group>
  );
}
