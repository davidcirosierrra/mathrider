import { useEffect, useMemo, useRef, type Ref } from 'react';
import { Billboard, Sparkles } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import * as THREE from 'three';
import { getPieceUnit, getRelicScale, getRelicZone } from '../../core/relics';
import { useEditFeedback } from '../../store/editFeedback';
import { useCurrentLevel, useGameStore } from '../../store/gameStore';
import { playRelicSound } from '../../utils/sound';
import { usePapyrusTexture, type PapyrusTexture } from './papyrusTexture';
import { createGlowTexture } from './textures';

/** Lo que tardan las hoja en llegar al marcador; `.papyrus-piece` lo espera. */
const FLIGHT_SECONDS = 0.55;
const FLASH_SECONDS = 0.4;
const HALO_OPACITY = 0.5;

/**
 * Hoja y halo van sin profundidad: si no se leen, no son un premio. El halo
 * no suma luz: el fondo está fuera del lienzo y al sumar saldría apagado.
 */
const HALO_ORDER = 14;
const SHEET_ORDER = 15;
/** Mientras se edita o se apunta, la hoja deja ver el puente y las trampas. */
const AIMING_OPACITY = 0.4;
const FADE_SPEED = 9;
/** Cuánto se comba la hoja, respecto a su alto. */
const BEND = 0.3;

interface PieceProps {
  texture: PapyrusTexture;
  halo: THREE.Texture;
  /** Ancho y alto de la hoja en la escena. */
  size: [number, number];
}

const getHaloSize = ([width, height]: [number, number]) =>
  [width * 1.15 + height * 0.9, height * 2.1] as const;

/** Hoja combada hacia atrás por los lados; la luz va pintada en la textura. */
function Sheet({
  texture,
  size,
  materialRef,
}: Omit<PieceProps, 'halo'> & {
  materialRef?: Ref<THREE.MeshBasicMaterial>;
}) {
  const [width, height] = size;
  const geometry = useMemo(() => {
    const sheet = new THREE.PlaneGeometry(width, height, 12, 1);
    const position = sheet.getAttribute('position');
    for (let i = 0; i < position.count; i += 1) {
      const across = (2 * position.getX(i)) / width;
      position.setZ(i, BEND * height * (1 - across ** 2));
    }
    return sheet;
  }, [width, height]);
  useEffect(() => () => geometry.dispose(), [geometry]);

  return (
    <mesh geometry={geometry} renderOrder={SHEET_ORDER}>
      <meshBasicMaterial
        ref={materialRef}
        map={texture.map}
        transparent
        depthTest={false}
        depthWrite={false}
        toneMapped={false}
      />
    </mesh>
  );
}

/** Fragmento por coger: flota y se mece, sin dejar de leerse de frente. */
function FloatingPiece({
  texture,
  halo,
  size,
  phase,
}: PieceProps & { phase: number }) {
  const groupRef = useRef<THREE.Group>(null);
  const sheetRef = useRef<THREE.Group>(null);
  const haloRef = useRef<THREE.Mesh>(null);
  const sheetMaterialRef = useRef<THREE.MeshBasicMaterial>(null);
  const haloMaterialRef = useRef<THREE.MeshBasicMaterial>(null);

  useFrame(({ clock }, delta) => {
    const t = clock.elapsedTime + phase;
    const breath = Math.sin(t * 1.8);
    if (groupRef.current) groupRef.current.position.y = Math.sin(t * 2) * 0.08;
    sheetRef.current?.rotation.set(
      Math.sin(t * 0.9) * 0.1,
      Math.sin(t * 1.1) * 0.32,
      Math.sin(t * 0.7) * 0.05
    );
    haloRef.current?.scale.setScalar(1 + breath * 0.05);
    const sheet = sheetMaterialRef.current;
    if (!sheet || !haloMaterialRef.current) return;
    const isAiming =
      useEditFeedback.getState().isTouching ||
      useGameStore.getState().slingshotPull !== null;
    sheet.opacity = THREE.MathUtils.damp(
      sheet.opacity,
      isAiming ? AIMING_OPACITY : 1,
      FADE_SPEED,
      delta
    );
    haloMaterialRef.current.opacity =
      HALO_OPACITY * (1 + breath * 0.2) * sheet.opacity;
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
        <group ref={sheetRef}>
          <Sheet texture={texture} size={size} materialRef={sheetMaterialRef} />
        </group>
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

/** Trozo cogido: destello donde estaba y la hoja vuela al marcador. */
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
          <Sheet texture={texture} size={size} />
        </Billboard>
      </group>
    </>
  );
}

function PapyrusFragment({
  index,
  halo,
}: {
  index: number;
  halo: THREE.Texture;
}) {
  const level = useCurrentLevel();
  const isCollected = useGameStore((s) => Boolean(s.collectedRelics[index]));
  const texture = usePapyrusTexture({
    source: level.equation.parts[index]!,
    levelNumber: level.number,
    index,
    count: level.equation.parts.length,
  });
  const [x, y] = level.collectibles[index]!;
  const { halfWidth, halfHeight } = getRelicZone(level, index);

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
      <CuboidCollider args={[halfWidth, halfHeight, 0.5]} sensor />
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
        <PapyrusFragment
          key={`${level.id}-relic-${idx}`}
          index={idx}
          halo={glow.halo}
        />
      ))}
    </group>
  );
}
