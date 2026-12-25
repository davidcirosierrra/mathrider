import { useEffect, useMemo, useRef } from 'react';
import { Billboard, Sparkles } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { CapsuleCollider, RigidBody } from '@react-three/rapier';
import * as THREE from 'three';
import { getPieceUnit, getRelicScale, getRelicZone } from '../../core/relics';
import { useCurrentLevel, useGameStore } from '../../store/gameStore';
import { playRelicSound } from '../../utils/sound';
import { useEquationTexture, type EquationTexture } from './equationTexture';
import { createGlowTexture } from './textures';

/** Lo que tardan las letras en llegar al marcador; `.piece-landed` lo espera. */
const FLIGHT_SECONDS = 0.55;
const FLASH_SECONDS = 0.4;
const HALO_OPACITY = 0.8;

/**
 * Letras y halo van sin profundidad: si no se leen, no son un premio. El halo
 * no suma luz: el fondo está fuera del lienzo y al sumar saldría apagado.
 */
const HALO_ORDER = 14;
const TEXT_ORDER = 15;

interface PieceProps {
  texture: EquationTexture;
  halo: THREE.Texture;
  /** Ancho y alto de las letras en la escena. */
  size: [number, number];
}

const getHaloSize = ([width, height]: [number, number]) =>
  [width * 1.15 + height * 0.9, height * 2.1] as const;

function Letters({ texture, size }: Omit<PieceProps, 'halo'>) {
  return (
    <mesh renderOrder={TEXT_ORDER}>
      <planeGeometry args={size} />
      <meshBasicMaterial
        map={texture.map}
        transparent
        depthTest={false}
        depthWrite={false}
        toneMapped={false}
      />
    </mesh>
  );
}

/** Trozo por coger: letras y halo flotan juntos, siempre de frente. */
function FloatingPiece({
  texture,
  halo,
  size,
  phase,
}: PieceProps & { phase: number }) {
  const groupRef = useRef<THREE.Group>(null);
  const haloRef = useRef<THREE.Mesh>(null);
  const haloMaterialRef = useRef<THREE.MeshBasicMaterial>(null);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime + phase;
    const breath = Math.sin(t * 1.8);
    if (groupRef.current) groupRef.current.position.y = Math.sin(t * 2) * 0.08;
    haloRef.current?.scale.setScalar(1 + breath * 0.05);
    if (haloMaterialRef.current)
      haloMaterialRef.current.opacity = HALO_OPACITY * (1 + breath * 0.2);
  });

  const [width, height] = size;
  return (
    <group ref={groupRef}>
      <Billboard>
        <mesh ref={haloRef} renderOrder={HALO_ORDER}>
          <planeGeometry args={[...getHaloSize(size)]} />
          <meshBasicMaterial
            ref={haloMaterialRef}
            map={halo}
            color="#ffab2e"
            transparent
            toneMapped={false}
            depthTest={false}
            depthWrite={false}
          />
        </mesh>
        <Letters texture={texture} size={size} />
        <Sparkles
          count={Math.round(6 + width * 3)}
          scale={[width * 1.1, height * 1.1, 0.4]}
          size={2.6}
          speed={0.5}
          opacity={0.85}
          color="#fde047"
        />
      </Billboard>
    </group>
  );
}

/** Dónde está en la pantalla el hueco del marcador, en coordenadas de cámara. */
function findSlot(index: number, canvas: HTMLElement): THREE.Vector2 | null {
  const slot = document.querySelector(`[data-landing="${index}"]`);
  if (!slot) return null;
  const at = slot.getBoundingClientRect();
  const box = canvas.getBoundingClientRect();
  return new THREE.Vector2(
    ((at.left + at.width / 2 - box.left) / box.width) * 2 - 1,
    1 - ((at.top + at.height / 2 - box.top) / box.height) * 2
  );
}

/** Trozo cogido: destello donde estaba y las letras vuelan al marcador. */
function CollectedPiece({
  texture,
  halo,
  size,
  index,
  origin,
}: PieceProps & { index: number; origin: [number, number] }) {
  const flightRef = useRef<THREE.Group>(null);
  const flashRef = useRef<THREE.Mesh>(null);
  const flashMaterialRef = useRef<THREE.MeshBasicMaterial>(null);
  const age = useRef(0);
  const slot = useRef<THREE.Vector2 | null>(null);

  useFrame(({ camera, gl }, delta) => {
    const flight = flightRef.current;
    const flash = flashRef.current;
    if (!flight || !flash || (!flight.visible && !flash.visible)) return;
    if (age.current === 0) slot.current = findSlot(index, gl.domElement);
    age.current += delta;

    const burst = Math.min(1, age.current / FLASH_SECONDS);
    flash.visible = burst < 1;
    flash.scale.setScalar(1 + 0.7 * (1 - (1 - burst) ** 2));
    if (flashMaterialRef.current) flashMaterialRef.current.opacity = 1 - burst;

    const t = Math.min(1, age.current / FLIGHT_SECONDS);
    flight.visible = t < 1 && slot.current !== null;
    if (!slot.current) return;
    // En pantalla y no en el mundo: el marcador no se mueve con la cámara
    const eased = t * t * (3 - 2 * t);
    const at = new THREE.Vector3(...origin, 0).project(camera);
    at.x = THREE.MathUtils.lerp(at.x, slot.current.x, eased);
    at.y = THREE.MathUtils.lerp(at.y, slot.current.y, eased);
    flight.position.copy(at.unproject(camera));
    flight.scale.setScalar(THREE.MathUtils.lerp(1, 0.3, eased));
  });

  return (
    <>
      <Billboard position={[...origin, 0]}>
        <mesh ref={flashRef} renderOrder={HALO_ORDER}>
          <planeGeometry args={[...getHaloSize(size)]} />
          <meshBasicMaterial
            ref={flashMaterialRef}
            map={halo}
            color="#ffe2a8"
            transparent
            toneMapped={false}
            depthTest={false}
            depthWrite={false}
          />
        </mesh>
      </Billboard>
      <group ref={flightRef} position={[...origin, 0]}>
        <Billboard>
          <Letters texture={texture} size={size} />
        </Billboard>
      </group>
    </>
  );
}

function EquationPiece({
  index,
  halo,
}: {
  index: number;
  halo: THREE.Texture;
}) {
  const level = useCurrentLevel();
  const isCollected = useGameStore((s) => Boolean(s.collectedRelics[index]));
  const texture = useEquationTexture(level.equation.parts[index]!);
  const [x, y] = level.collectibles[index]!;
  const { halfLength, radius } = getRelicZone(level, index);

  const onCollect = () => {
    const { status, collectedRelics, collectRelic } = useGameStore.getState();
    if (status !== 'running' || collectedRelics[index]) return;
    collectRelic(index);
    playRelicSound();
  };

  const unit = texture ? getPieceUnit(texture.width) * getRelicScale(level) : 0;
  const piece = texture && {
    texture,
    halo,
    size: [texture.width * unit, texture.height * unit] as [number, number],
  };

  if (isCollected) {
    return piece && <CollectedPiece {...piece} index={index} origin={[x, y]} />;
  }
  return (
    <RigidBody
      type="fixed"
      position={[x, y, 0]}
      colliders={false}
      sensor
      onIntersectionEnter={onCollect}
    >
      <CapsuleCollider
        args={[halfLength, radius]}
        rotation={[0, 0, Math.PI / 2]}
        sensor
      />
      {piece && <FloatingPiece {...piece} phase={x} />}
    </RigidBody>
  );
}

export function Collectibles() {
  const level = useCurrentLevel();
  const glow = useMemo(() => createGlowTexture(), []);
  useEffect(
    () => () => {
      glow.halo.dispose();
      glow.beam.dispose();
    },
    [glow]
  );

  return (
    <group>
      {level.collectibles.map((_, idx) => (
        <EquationPiece
          key={`${level.id}-relic-${idx}`}
          index={idx}
          halo={glow.halo}
        />
      ))}
    </group>
  );
}
