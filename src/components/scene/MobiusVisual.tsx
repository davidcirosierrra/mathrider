import { useEffect, useMemo, useRef, type Ref } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  createEngravedBronzeTexture,
  createEulerRelicTexture,
} from './textures';

/**
 * Builds a thickened Möbius-band geometry with a half-twist
 * for the inner relic ribbon.
 */
function createMobiusBandGeometry(): THREE.BufferGeometry {
  const uSegs = 64;
  const vSegs = 12;
  const majorR = 0.43;
  const halfWidth = 0.14;

  const positions: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= uSegs; i++) {
    const u = (i / uSegs) * Math.PI * 2;
    const cosU = Math.cos(u);
    const sinU = Math.sin(u);
    const halfU = u * 0.5;
    const cosHalfU = Math.cos(halfU);
    const sinHalfU = Math.sin(halfU);

    for (let j = 0; j <= vSegs; j++) {
      const v = (j / vSegs) * 2 - 1;
      const w = v * halfWidth;
      const r = majorR + w * cosHalfU;
      const x = r * cosU;
      const y = r * sinU;
      const z = w * sinHalfU;
      positions.push(x, y, z);
    }
  }

  for (let i = 0; i < uSegs; i++) {
    for (let j = 0; j < vSegs; j++) {
      const a = i * (vSegs + 1) + j;
      const b = a + vSegs + 1;
      const c = a + 1;
      const d = b + 1;
      indices.push(a, b, d, a, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** Poco metálico: la escena no tiene nada que reflejar y saldría negro. */
const BRONZE = {
  metalness: 0.2,
  roughness: 0.36,
  emissive: '#ffb765',
  emissiveIntensity: 0.05,
};

/** Dibujo de Möbius, el mismo en la partida y en la ayuda; lo mueve quien lo usa. */
export function MobiusVisual({
  position,
  scale = 1,
  visualRef,
  ringRef,
}: {
  position: [number, number, number];
  scale?: number;
  visualRef?: Ref<THREE.Group>;
  /** Lo que rueda. */
  ringRef: Ref<THREE.Group>;
}) {
  const coreRef = useRef<THREE.Group | null>(null);
  const astrolabeRef = useRef<THREE.Mesh | null>(null);

  const mobiusGeo = useMemo(() => createMobiusBandGeometry(), []);
  const bronzeTex = useMemo(() => createEngravedBronzeTexture(), []);
  const eulerTex = useMemo(() => createEulerRelicTexture(), []);

  useEffect(() => {
    return () => {
      mobiusGeo.dispose();
      bronzeTex.dispose();
      eulerTex.dispose();
    };
  }, [mobiusGeo, bronzeTex, eulerTex]);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (coreRef.current) {
      coreRef.current.rotation.y = Math.sin(t * 1.3) * 0.22;
      coreRef.current.scale.setScalar(1 + Math.sin(t * 3.6) * 0.06);
    }
    if (astrolabeRef.current) {
      astrolabeRef.current.rotation.y = t * 1.5;
      astrolabeRef.current.rotation.x = Math.PI / 3 + Math.sin(t * 1.1) * 0.25;
    }
  });

  return (
    <>
      {/* Ancient Bronze Möbius Relic Visual */}
      <group ref={visualRef} position={position} scale={scale}>
        {/* Rolling Engraved Bronze Ring */}
        <group ref={ringRef}>
          <mesh castShadow receiveShadow>
            <torusGeometry args={[0.42, 0.15, 20, 48]} />
            <meshStandardMaterial
              map={bronzeTex}
              {...BRONZE}
              emissiveMap={bronzeTex}
            />
          </mesh>

          {/* Inner twisted Möbius ribbon */}
          <mesh geometry={mobiusGeo} castShadow>
            <meshStandardMaterial
              map={bronzeTex}
              {...BRONZE}
              emissiveMap={bronzeTex}
              side={THREE.DoubleSide}
            />
          </mesh>

          {/* 4 Dark Bronze Rivet Clamps around the relic */}
          {[0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2].map((angle) => (
            <mesh
              key={angle}
              position={[Math.cos(angle) * 0.42, Math.sin(angle) * 0.42, 0]}
              rotation={[0, 0, angle]}
            >
              <boxGeometry args={[0.18, 0.08, 0.34]} />
              <meshStandardMaterial
                color="#6b4522"
                metalness={0.2}
                roughness={0.5}
              />
            </mesh>
          ))}
        </group>

        {/* Glowing e^(iπ) Relic Core */}
        <group ref={coreRef}>
          <mesh>
            <planeGeometry args={[0.42, 0.42]} />
            <meshBasicMaterial
              map={eulerTex}
              transparent
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
        </group>

        {/* Luz propia: que no se apague en las zonas oscuras */}
        <pointLight
          position={[-0.3, 0.7, 1.5]}
          color="#ffe0b0"
          intensity={0.9}
          distance={3.6}
          decay={1.6}
        />

        {/* Thin spinning brass astrolabe ring */}
        <mesh ref={astrolabeRef} rotation={[Math.PI / 3, 0, 0]}>
          <torusGeometry args={[0.24, 0.018, 8, 28]} />
          <meshStandardMaterial
            color="#ffc94d"
            emissive="#b06a10"
            emissiveIntensity={0.6}
            metalness={0.2}
            roughness={0.25}
          />
        </mesh>
      </group>
    </>
  );
}
