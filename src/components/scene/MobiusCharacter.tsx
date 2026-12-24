import { useEffect, useMemo, useRef } from 'react';
import { Html } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import type { RapierRigidBody } from '@react-three/rapier';
import * as THREE from 'three';
import { getLaunchX, getLaunchY, MOBIUS_RADIUS } from '../../core/launchPad';
import {
  bounceAt,
  pullToLaunch,
  restitutionToBounce,
} from '../../core/physicsControls';
import { useCurrentLevel, useGameStore } from '../../store/gameStore';
import { playLaunchSound } from '../../utils/sound';
import { IconButton } from '../ui/Button';
import { RetryIcon } from '../ui/icons';
import { LaunchArrows } from './LaunchArrows';
import { RunBall } from './RunBall';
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

/** Möbius: su dibujo, la puntería y, durante el tiro, la bola física. */
export function MobiusCharacter() {
  const status = useGameStore((s) => s.status);
  const runId = useGameStore((s) => s.runId);
  const level = useCurrentLevel();
  const launchX = getLaunchX(level);
  const launchY = getLaunchY(level);

  const bodyRef = useRef<RapierRigidBody | null>(null);
  const visualRef = useRef<THREE.Group | null>(null);
  const ringRef = useRef<THREE.Group | null>(null);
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

  useFrame(({ clock }, delta) => {
    const t = clock.elapsedTime;
    if (coreRef.current) {
      coreRef.current.rotation.y = Math.sin(t * 1.3) * 0.22;
      coreRef.current.scale.setScalar(1 + Math.sin(t * 3.6) * 0.06);
    }
    if (astrolabeRef.current) {
      astrolabeRef.current.rotation.y = t * 1.5;
      astrolabeRef.current.rotation.x = Math.PI / 3 + Math.sin(t * 1.1) * 0.25;
    }

    const visual = visualRef.current;
    const ring = ringRef.current;
    if (!visual || !ring) return;

    if (status === 'idle') {
      const { slingshotPull, physicsOpen, gravity, restitution } =
        useGameStore.getState();
      let height = Math.sin(t * 2.6) * 0.03;
      let lean = Math.sin(t * 1.5) * 0.035;
      // Quieto al apuntar: las flechas salen de su centro
      if (slingshotPull) height = lean = 0;
      else if (physicsOpen) {
        height = bounceAt(t, restitutionToBounce(restitution), gravity);
        lean = 0;
      }
      visual.position.set(launchX, launchY + height, 0);
      visual.rotation.set(0, 0, lean);
      ring.rotation.z = t * 0.35;
      return;
    }

    // Al acabar el tiro se queda donde estaba
    const body = bodyRef.current;
    if (status !== 'running' || !body) return;
    const { x, y } = body.translation();
    const velocityX = body.linvel().x;
    visual.position.set(x, y, 0);
    visual.rotation.z = THREE.MathUtils.lerp(
      visual.rotation.z,
      THREE.MathUtils.clamp(-velocityX * 0.022, -0.2, 0.2),
      0.12
    );
    ring.rotation.z -= (velocityX * Math.min(delta, 0.05)) / MOBIUS_RADIUS;
  });

  return (
    <>
      {status === 'running' && <RunBall key={runId} bodyRef={bodyRef} />}
      {status === 'idle' && <Aim />}

      {/* Ancient Bronze Möbius Relic Visual */}
      <group ref={visualRef} position={[launchX, launchY, 0]}>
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

/** Flechas del tiro y botón para repetir el último. */
function Aim() {
  const level = useCurrentLevel();
  const attempts = useGameStore((s) => s.attempts);
  const pull = useGameStore((s) => s.slingshotPull);
  const physicsOpen = useGameStore((s) => s.physicsOpen);
  const equationError = useGameStore((s) => s.equationError);
  const isMenuOpen = useGameStore((s) => s.isMenuOpen);
  const lastSpeed = useGameStore((s) => s.initialSpeed);
  const lastAngle = useGameStore((s) => s.launchAngle);
  const startRun = useGameStore((s) => s.startRun);

  const launchX = getLaunchX(level);
  const launchY = getLaunchY(level);
  const launch = pull && pullToLaunch(pull.dx, pull.dy);
  const canRetry = attempts > 0 && !pull && !physicsOpen && !equationError;

  return (
    <>
      {/* Último tiro, tenue para comparar, y tiro que se está apuntando */}
      {attempts > 0 && pull && (
        <LaunchArrows
          origin={[launchX, launchY]}
          speed={lastSpeed}
          angle={lastAngle}
          isGhost
        />
      )}
      {launch && (
        <LaunchArrows
          origin={[launchX, launchY]}
          speed={launch.speed}
          angle={launch.angle}
        />
      )}
      {canRetry && !isMenuOpen && (
        <Html position={[launchX, launchY + 1.55, 0]} center>
          <div onPointerDown={(e) => e.stopPropagation()}>
            <IconButton
              label="Repetir el último tiro"
              isFloating
              playSound={playLaunchSound}
              onClick={startRun}
            >
              <RetryIcon />
            </IconButton>
          </div>
        </Html>
      )}
    </>
  );
}
