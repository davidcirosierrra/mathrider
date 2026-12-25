import { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from '../../store/gameStore';
import { playFailSound } from '../../utils/sound';

/** Lo que se ve el choque antes de que el resultado tape la escena. */
const CRASH_MS = 650;
const FLASH_SECONDS = 0.45;

/** Destello en el punto del choque; al apagarse da paso a la derrota. */
export function CrashFlash() {
  const crash = useGameStore((s) => (s.status === 'crashed' ? s.crash : null));
  const failRun = useGameStore((s) => s.failRun);

  useEffect(() => {
    if (!crash) return;
    const timer = setTimeout(() => {
      failRun();
      playFailSound();
    }, CRASH_MS);
    return () => clearTimeout(timer);
  }, [crash, failRun]);

  return crash && <Flash x={crash.x} y={crash.y} />;
}

function Flash({ x, y }: { x: number; y: number }) {
  const ringRef = useRef<THREE.Mesh>(null);
  const coreRef = useRef<THREE.Mesh>(null);
  const age = useRef(0);

  useFrame((_, delta) => {
    age.current += delta;
    const t = Math.min(1, age.current / FLASH_SECONDS);
    const fade = 1 - t;
    const set = (mesh: THREE.Mesh | null, scale: number) => {
      if (!mesh) return;
      mesh.scale.setScalar(scale);
      (mesh.material as THREE.MeshBasicMaterial).opacity = fade;
    };
    set(ringRef.current, 0.4 + 1.3 * (1 - fade * fade));
    set(coreRef.current, 0.3 + 0.25 * fade);
  });

  // Sin profundidad: el punto exacto suele quedar tras el orbe o el puente
  return (
    <group position={[x, y, 0]}>
      <mesh ref={ringRef} renderOrder={10}>
        <ringGeometry args={[0.8, 1, 40]} />
        <meshBasicMaterial color="#ff5a3c" transparent depthTest={false} />
      </mesh>
      <mesh ref={coreRef} renderOrder={11}>
        <circleGeometry args={[1, 32]} />
        <meshBasicMaterial color="#fff1d0" transparent depthTest={false} />
      </mesh>
    </group>
  );
}
