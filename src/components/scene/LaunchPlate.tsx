import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import { MAX_PULL_DIST } from '../../core/physicsControls';
import { useGameStore } from '../../store/gameStore';
import { createGlowTexture, createOrbMistTexture } from './textures';

const RADIUS = 0.86;
/** Luz del plato: en reposo, rodando y lo que suma el destello del tiro. */
const REST = 1;
const RUNNING = 0.45;
const BURST = 1.6;

/** Cuenco muy abierto; su borde queda a la altura del suelo de la salida. */
function createPlateGeometry(): THREE.BufferGeometry {
  const profile = [
    [0, -0.2],
    [0.3, -0.19],
    [0.55, -0.14],
    [0.75, -0.06],
    [RADIUS, 0.03],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  return new THREE.LatheGeometry(profile, 48);
}

/**
 * Plato de luz del que sale el orbe, pareja de la esfera de la meta. Es solo
 * dibujo: el orbe se apoya en la caja invisible de `START_LEDGE`.
 */
export function LaunchPlate({ glowColor }: { glowColor: string }) {
  const groupRef = useRef<THREE.Group>(null);
  const ringsRef = useRef<THREE.Group>(null);
  const mistRef = useRef<THREE.Mesh>(null);
  const beamRef = useRef<THREE.MeshBasicMaterial>(null);
  const haloRef = useRef<THREE.MeshBasicMaterial>(null);
  const rimRef = useRef<THREE.MeshBasicMaterial>(null);
  const lightRef = useRef<THREE.PointLight>(null);
  const power = useRef(REST);
  const lastRun = useRef(false);

  const plate = useMemo(() => createPlateGeometry(), []);
  const mistTex = useMemo(() => createOrbMistTexture('#fbbf24'), []);
  const glow = useMemo(() => createGlowTexture(), []);
  useEffect(
    () => () => {
      plate.dispose();
      mistTex.dispose();
      glow.halo.dispose();
      glow.beam.dispose();
    },
    [plate, mistTex, glow]
  );

  useFrame(({ clock }, delta) => {
    const { status, slingshotPull: pull } = useGameStore.getState();
    const isRunning = status === 'running';
    if (isRunning && !lastRun.current) power.current += BURST;
    lastRun.current = isRunning;

    const tension = pull ? Math.hypot(pull.dx, pull.dy) / MAX_PULL_DIST : 0;
    const target = status === 'idle' ? REST + tension * 0.8 : RUNNING;
    power.current = THREE.MathUtils.damp(power.current, target, 5, delta);

    const t = clock.elapsedTime;
    const level = power.current * (1 + Math.sin(t * 2.6) * 0.06);
    if (beamRef.current) beamRef.current.opacity = Math.min(1, 0.4 * level);
    if (haloRef.current) haloRef.current.opacity = Math.min(1, 0.55 * level);
    if (rimRef.current)
      rimRef.current.opacity = Math.min(1, 0.55 + 0.4 * level);
    if (lightRef.current) lightRef.current.intensity = 2.2 * level;
    if (mistRef.current) mistRef.current.rotation.y += delta * 0.5;
    if (ringsRef.current) {
      ringsRef.current.scale.setScalar(1 + tension * 0.12);
      ringsRef.current.position.y = Math.sin(t * 2.2) * 0.02;
    }
  });

  return (
    <group ref={groupRef}>
      {/* Resplandor por detrás: recorta el orbe contra el fondo oscuro */}
      <mesh position={[0, 0.55, -0.9]}>
        <planeGeometry args={[3.4, 3]} />
        <meshBasicMaterial
          ref={haloRef}
          map={glow.halo}
          color="#ffd28a"
          transparent
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {/* Haz que sube del plato */}
      <mesh position={[0, 0.52, 0]}>
        <cylinderGeometry
          args={[RADIUS * 1.05, RADIUS * 0.8, 1, 40, 1, true]}
        />
        <meshBasicMaterial
          ref={beamRef}
          map={glow.beam}
          color="#ffe2a8"
          transparent
          side={THREE.DoubleSide}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {/* Plato: el mismo cristal y la misma bruma que la esfera de la meta */}
      <mesh geometry={plate}>
        <meshStandardMaterial
          color="#fde9b0"
          emissive={glowColor}
          emissiveIntensity={1.1}
          transparent
          opacity={0.45}
          roughness={0.12}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
      <mesh ref={mistRef} geometry={plate} scale={0.95}>
        <meshBasicMaterial
          map={mistTex}
          transparent
          opacity={0.85}
          blending={THREE.AdditiveBlending}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>

      <mesh position={[0, 0.03, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[RADIUS, 0.028, 10, 64]} />
        <meshBasicMaterial ref={rimRef} color="#ffe9b0" transparent />
      </mesh>
      <group ref={ringsRef}>
        {[
          [0.56, -0.27, 0.6],
          [0.32, -0.38, 0.4],
        ].map(([radius, y, opacity]) => (
          <mesh key={y} position={[0, y!, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[radius, 0.018, 8, 48]} />
            <meshBasicMaterial
              color={glowColor}
              transparent
              opacity={opacity}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
        ))}
      </group>

      <Sparkles
        count={22}
        position={[0, 0.5, 0]}
        scale={[1.5, 1.1, 1.2]}
        size={2.6}
        speed={0.8}
        opacity={0.85}
        color="#fde047"
      />
      <pointLight
        ref={lightRef}
        position={[0, 0.12, 0.95]}
        color="#ffd9a0"
        distance={4}
        decay={1.6}
      />
    </group>
  );
}
