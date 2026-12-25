import { useRef } from 'react';
import { Billboard } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { BallCollider, RigidBody } from '@react-three/rapier';
import * as THREE from 'three';
import { RELIC_RADIUS } from '../../core/world';
import { useCurrentLevel, useGameStore } from '../../store/gameStore';
import { playRelicSound } from '../../utils/sound';
import { useEquationTexture } from './equationTexture';

/** Alto de la letra en la escena y lo más ancho que puede salir un trozo. */
const TEXT_HEIGHT = 1.15;
const MAX_TEXT_WIDTH = 2.6;
/** Distancia de cámara a la que va a su tamaño: en las fases largas crece. */
const READING_DISTANCE = 11.5;

/** Trozo de la ecuación de la fase, siempre de frente dentro de su aro. */
function EquationPiece({
  part,
  position,
  collected,
  onCollect,
}: {
  part: string;
  position: [number, number];
  collected: boolean;
  onCollect: () => void;
}) {
  const pieceRef = useRef<THREE.Group | null>(null);
  const ringRef = useRef<THREE.Mesh | null>(null);
  const texture = useEquationTexture(part);

  useFrame((state) => {
    if (collected) return;
    const t = state.clock.elapsedTime + position[0];
    // Se mece sin ponerse de canto: tacharía la letra
    ringRef.current?.rotation.set(
      Math.sin(t * 1.7) * 0.45,
      Math.cos(t * 1.3) * 0.55,
      0
    );
    if (pieceRef.current) {
      pieceRef.current.position.y =
        Math.sin(state.clock.elapsedTime * 3.2 + position[0]) * 0.1;
      const distance = state.camera.position.length();
      pieceRef.current.scale.setScalar(
        Math.max(1, distance / READING_DISTANCE)
      );
    }
  });

  if (collected) return null;
  const width = texture
    ? Math.min(MAX_TEXT_WIDTH, TEXT_HEIGHT * texture.aspect)
    : 0;

  return (
    <RigidBody
      type="fixed"
      position={[position[0], position[1], 0]}
      colliders={false}
      sensor
      onIntersectionEnter={onCollect}
    >
      <BallCollider args={[RELIC_RADIUS]} sensor />
      <group ref={pieceRef}>
        {texture && (
          <Billboard>
            {/* Por delante de postes y puente: si no se lee, no es un premio */}
            <mesh renderOrder={15}>
              <planeGeometry args={[width, width / texture.aspect]} />
              <meshBasicMaterial
                map={texture.map}
                transparent
                depthTest={false}
                depthWrite={false}
                toneMapped={false}
              />
            </mesh>
          </Billboard>
        )}
        <mesh ref={ringRef}>
          <torusGeometry args={[0.5, 0.022, 8, 40]} />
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
  const collectedRelics = useGameStore((s) => s.collectedRelics);
  const status = useGameStore((s) => s.status);
  const collectRelic = useGameStore((s) => s.collectRelic);

  const level = useCurrentLevel();

  return (
    <group>
      {level.collectibles.map((pos, idx) => (
        <EquationPiece
          key={`${level.id}-relic-${idx}`}
          part={level.equation.parts[idx]!}
          position={pos}
          collected={Boolean(collectedRelics[idx])}
          onCollect={() => {
            if (status === 'running' && !collectedRelics[idx]) {
              collectRelic(idx);
              playRelicSound();
            }
          }}
        />
      ))}
    </group>
  );
}
