import { useEffect, useMemo, useRef } from 'react';
import { Html, Line } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import {
  BallCollider,
  RigidBody,
  type RapierRigidBody,
} from '@react-three/rapier';
import { RotateCw } from 'lucide-react';
import * as THREE from 'three';
import { useGameStore } from '../../store/gameStore';
import { getLevelByIndex } from '../../core/levels';
import {
  launchToPull,
  launchVelocity,
  pullToLaunch,
} from '../../core/physicsControls';
import { playFailSound, playLaunchSound, playVictorySound } from '../../utils/sound';
import {
  createEngravedBronzeTexture,
  createEulerRelicTexture,
} from './textures';

const RADIUS = 0.59;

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

export function MobiusCharacter() {
  const currentLevelIndex = useGameStore((s) => s.currentLevelIndex);
  const status = useGameStore((s) => s.status);
  const friction = useGameStore((s) => s.friction);
  const restitution = useGameStore((s) => s.restitution);
  const initialSpeed = useGameStore((s) => s.initialSpeed);
  const launchAngle = useGameStore((s) => s.launchAngle);
  const physicsOpen = useGameStore((s) => s.physicsOpen);
  const slingshotPull = useGameStore((s) => s.slingshotPull);
  const runId = useGameStore((s) => s.runId);
  const audioEnabled = useGameStore((s) => s.audioEnabled);
  const segments = useGameStore((s) => s.segments);
  const setActiveRunSegmentIndex = useGameStore(
    (s) => s.setActiveRunSegmentIndex
  );
  const completeLevel = useGameStore((s) => s.completeLevel);
  const failRun = useGameStore((s) => s.failRun);
  const attempts = useGameStore((s) => s.attempts);
  const equationError = useGameStore((s) => s.equationError);
  const startRun = useGameStore((s) => s.startRun);
  const tickTimer = useGameStore((s) => s.tickTimer);

  const level = getLevelByIndex(currentLevelIndex);
  const launchX = level.domain[0] - 0.78;
  const goalX = level.domain[1] + 0.78;
  const launchY = level.startY + RADIUS + 0.06;

  const bodyRef = useRef<RapierRigidBody | null>(null);
  const visualGroupRef = useRef<THREE.Group | null>(null);
  const ringRef = useRef<THREE.Group | null>(null);
  const coreRef = useRef<THREE.Group | null>(null);
  const astrolabeRef = useRef<THREE.Mesh | null>(null);
  const launchedRef = useRef(false);
  const stuckTimeRef = useRef(0);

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

  useEffect(() => {
    launchedRef.current = false;
    stuckTimeRef.current = 0;
  }, [status, runId, level.id]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const body = bodyRef.current;
    const vis = visualGroupRef.current;
    const ring = ringRef.current;
    const core = coreRef.current;

    if (!vis) return;

    if (core) {
      core.rotation.y = Math.sin(t * 1.3) * 0.22;
      const pulse = 1 + Math.sin(t * 3.6) * 0.06;
      core.scale.setScalar(pulse);
    }

    if (astrolabeRef.current) {
      astrolabeRef.current.rotation.y = t * 1.5;
      astrolabeRef.current.rotation.x = Math.PI / 3 + Math.sin(t * 1.1) * 0.25;
    }

    if (status === 'idle') {
      const pull = useGameStore.getState().slingshotPull;
      if (pull) {
        vis.position.set(launchX + pull.dx, launchY + pull.dy, 0);
        vis.rotation.set(0, 0, 0);
      } else {
        const bob = Math.sin(t * 2.6) * 0.03;
        vis.position.set(launchX, launchY + bob, 0);
        vis.rotation.set(0, 0, Math.sin(t * 1.5) * 0.035);
      }
      if (ring) {
        ring.rotation.z = t * 0.35;
      }
      return;
    }

    if (!body) return;

    if (status === 'running' && !launchedRef.current) {
      const [vx, vy] = launchVelocity(initialSpeed, launchAngle);
      body.wakeUp();
      body.setLinvel({ x: vx, y: vy, z: 0 }, true);
      body.setAngvel({ x: 0, y: 0, z: -vx / RADIUS }, true);
      launchedRef.current = true;
    }

    const pos = body.translation();
    const vel = body.linvel();
    vis.position.set(pos.x, pos.y, 0);

    const targetLean = THREE.MathUtils.clamp(-vel.x * 0.022, -0.2, 0.2);
    vis.rotation.z = THREE.MathUtils.lerp(vis.rotation.z, targetLean, 0.12);

    if (ring) {
      ring.rotation.z -= (vel.x * dt) / RADIUS;
    }

    if (status === 'running') {
      tickTimer(dt);

      const segIdx = segments.findIndex(
        (seg, idx) =>
          pos.x >= seg.xStart &&
          (pos.x < seg.xEnd || (idx === segments.length - 1 && pos.x <= seg.xEnd))
      );
      setActiveRunSegmentIndex(segIdx >= 0 ? segIdx : null);

      const inGoalX = pos.x >= goalX - 1.1 && pos.x <= goalX + 2.2;
      const inGoalY = pos.y >= level.goalY - 0.5 && pos.y <= level.goalY + 3.0;
      if (inGoalX && inGoalY) {
        completeLevel();
        playVictorySound(audioEnabled);
        return;
      }

      if (pos.y < -9.5 || pos.x > goalX + 5.5 || pos.x < launchX - 5.5) {
        failRun();
        playFailSound(audioEnabled);
        return;
      }

      const speed = Math.hypot(vel.x, vel.y);
      stuckTimeRef.current = speed < 0.08 ? stuckTimeRef.current + dt : 0;
      if (stuckTimeRef.current >= 1.2) {
        failRun();
        playFailSound(audioEnabled);
      }
    }
  });

  const [initVx, initVy] = launchVelocity(initialSpeed, launchAngle);
  const pullLaunch = slingshotPull
    ? pullToLaunch(slingshotPull.dx, slingshotPull.dy)
    : null;
  const lastShot = launchToPull(initialSpeed, launchAngle);

  return (
    <>
      <RigidBody
        key={`${level.id}-${runId}-${status === 'running' ? 'dyn' : 'kin'}`}
        ref={bodyRef}
        type={status === 'running' ? 'dynamic' : 'fixed'}
        position={[launchX, launchY, 0]}
        linearVelocity={status === 'running' ? [initVx, initVy, 0] : [0, 0, 0]}
        angularVelocity={
          status === 'running' ? [0, 0, -initVx / RADIUS] : [0, 0, 0]
        }
        colliders={false}
        enabledTranslations={[true, true, false]}
        enabledRotations={[false, false, true]}
        linearDamping={0.04}
        angularDamping={0.06}
        ccd
      >
        <BallCollider
          args={[RADIUS]}
          friction={friction}
          restitution={restitution}
          density={1.2}
        />
      </RigidBody>

      {/* Last shot ghost mark & active slingshot band */}
      {status === 'idle' && (physicsOpen || slingshotPull) && (
        <mesh position={[launchX + lastShot.dx, launchY + lastShot.dy, 0]}>
          <ringGeometry args={[0.14, 0.22, 20]} />
          <meshBasicMaterial color="#fde047" transparent opacity={0.5} side={THREE.DoubleSide} />
        </mesh>
      )}
      {status === 'idle' && slingshotPull && (
        <group>
          <Line
            points={[
              [launchX, launchY, 0.36],
              [launchX + slingshotPull.dx, launchY + slingshotPull.dy, 0],
            ]}
            color={pullLaunch ? '#fbbf24' : '#9ca3af'}
            lineWidth={3.5}
          />
          <Line
            points={[
              [launchX, launchY, -0.36],
              [launchX + slingshotPull.dx, launchY + slingshotPull.dy, 0],
            ]}
            color={pullLaunch ? '#fbbf24' : '#9ca3af'}
            lineWidth={3.5}
          />
          <Html
            position={[launchX, launchY + 1.2, 0]}
            center
            style={{ pointerEvents: 'none' }}
          >
            <div className="whitespace-nowrap border border-amber-400/80 bg-black/80 px-2 py-0.5 font-mono text-[10px] font-bold text-yellow-300 shadow">
              {pullLaunch
                ? `${pullLaunch.speed.toFixed(1)} m/s${
                    Math.abs(pullLaunch.angle) > 0.02
                      ? ` · ${Math.round((pullLaunch.angle * 180) / Math.PI)}°`
                      : ''
                  }`
                : 'SOLTAR = CANCELAR'}
            </div>
          </Html>
        </group>
      )}

      {/* Repite el último tiro con la misma fuerza y ángulo */}
      {status === 'idle' &&
        attempts > 0 &&
        !slingshotPull &&
        !physicsOpen &&
        !equationError && (
          <Html position={[launchX, launchY + 1.55, 0]} center>
            <button
              type="button"
              aria-label="Repetir el último tiro"
              title="Repetir el último tiro"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={() => {
                playLaunchSound(audioEnabled);
                startRun();
              }}
              className="retro-btn flex h-9 w-9 cursor-pointer items-center justify-center"
            >
              <RotateCw className="h-4 w-4" />
            </button>
          </Html>
        )}

      {/* Ancient Bronze Möbius Relic Visual */}
      <group ref={visualGroupRef} position={[launchX, launchY, 0]}>
        {/* Rolling Engraved Bronze Ring */}
        <group ref={ringRef}>
          <mesh castShadow receiveShadow>
            <torusGeometry args={[0.42, 0.15, 20, 48]} />
            <meshStandardMaterial
              map={bronzeTex}
              metalness={0.72}
              roughness={0.42}
            />
          </mesh>

          {/* Inner twisted Möbius ribbon */}
          <mesh geometry={mobiusGeo} castShadow>
            <meshStandardMaterial
              map={bronzeTex}
              color="#d4a048"
              metalness={0.75}
              roughness={0.35}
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
                color="#472d16"
                metalness={0.65}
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

        {/* Thin spinning brass astrolabe ring */}
        <mesh ref={astrolabeRef} rotation={[Math.PI / 3, 0, 0]}>
          <torusGeometry args={[0.24, 0.018, 8, 28]} />
          <meshStandardMaterial
            color="#d99b26"
            metalness={0.85}
            roughness={0.25}
          />
        </mesh>
      </group>
    </>
  );
}
