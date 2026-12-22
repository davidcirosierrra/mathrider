import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Sparkles } from '@react-three/drei';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import * as THREE from 'three';
import { getLaunchX, LEDGE_BACK, LEDGE_EDGE } from '../../core/launchPad';
import { getLevelByIndex, WORLDS } from '../../core/levels';
import { useGameStore } from '../../store/gameStore';
import { playFailSound } from '../../utils/sound';
import {
  createAncientTempleStoneTexture,
  createGoalEmblemTexture,
  createOrbMistTexture,
} from './textures';
import { Traps } from './Traps';

/** Peana de salida: corta por delante para poder tirar hacia abajo. */
const START_WIDTH = LEDGE_BACK + LEDGE_EDGE;
const START_CENTER = (LEDGE_EDGE - LEDGE_BACK) / 2;

const LEVEL_GOAL_SYMBOLS: Record<string, string> = {
  'sine-1': 'sin(x)',
  'sine-2': 'cos(x)',
  'fractal-1': '∑ sin(2ⁿx)',
  'fractal-2': 'z² + c',
  'gravity-1': '½ g t²',
  'gravity-2': 'F = m·g',
  'infinite-1': 'lim x→∞',
  'infinite-2': 'sin(x)/x',
  'chaos-1': 'dx/dt',
  'chaos-2': '∮ f(x)dx',
};

/**
 * Builds an irregular, fractured stone slab geometry (broken temple ledge)
 * instead of a clean rectangle.
 */
function createBrokenSlabGeometry(
  width: number,
  depth: number,
  thickness: number,
  breakSide: 'left' | 'right'
): THREE.BufferGeometry {
  const hw = width / 2;
  const hd = depth / 2;
  const shape = new THREE.Shape();

  if (breakSide === 'left') {
    shape.moveTo(-hw + 0.14, -hd + 0.1);
    shape.lineTo(-hw - 0.12, -hd * 0.45);
    shape.lineTo(-hw + 0.08, -hd * 0.1);
    shape.lineTo(-hw - 0.16, hd * 0.25);
    shape.lineTo(-hw + 0.06, hd * 0.65);
    shape.lineTo(-hw + 0.22, hd - 0.05);
    shape.lineTo(hw - 0.08, hd - 0.04);
    shape.lineTo(hw, hd - 0.22);
    shape.lineTo(hw, -hd + 0.18);
    shape.lineTo(hw - 0.14, -hd + 0.02);
    shape.closePath();
  } else {
    shape.moveTo(-hw, -hd + 0.16);
    shape.lineTo(-hw, hd - 0.18);
    shape.lineTo(-hw + 0.12, hd - 0.04);
    shape.lineTo(hw - 0.2, hd - 0.06);
    shape.lineTo(hw + 0.1, hd * 0.55);
    shape.lineTo(hw - 0.08, hd * 0.18);
    shape.lineTo(hw + 0.14, -hd * 0.2);
    shape.lineTo(hw - 0.06, -hd * 0.62);
    shape.lineTo(hw - 0.22, -hd + 0.04);
    shape.lineTo(-hw + 0.1, -hd + 0.02);
    shape.closePath();
  }

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.03,
    bevelSegments: 1,
  });

  geo.rotateX(Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

function BrokenLedgeVisual({
  stoneTex,
  breakSide,
  width = 1.95,
}: {
  stoneTex: THREE.CanvasTexture;
  breakSide: 'left' | 'right';
  width?: number;
}) {
  const slabGeo = useMemo(
    () => createBrokenSlabGeometry(width, 2.7, 0.28, breakSide),
    [breakSide, width]
  );

  useEffect(() => {
    return () => {
      slabGeo.dispose();
    };
  }, [slabGeo]);

  // Las piedras de debajo se reparten a lo ancho de la losa
  const dir = (breakSide === 'left' ? -1 : 1) * (width / 1.95);

  return (
    <group>
      <mesh geometry={slabGeo} castShadow receiveShadow>
        <meshStandardMaterial map={stoneTex} roughness={0.94} />
      </mesh>
      <mesh
        position={[dir * 0.62, -0.36, 0.58]}
        rotation={[0.3, 0.5, -0.25]}
        castShadow
      >
        <dodecahedronGeometry args={[0.22, 0]} />
        <meshStandardMaterial map={stoneTex} color="#826a4f" roughness={0.96} />
      </mesh>
      <mesh
        position={[dir * 0.45, -0.44, -0.52]}
        rotation={[-0.2, 0.4, 0.35]}
        castShadow
      >
        <dodecahedronGeometry args={[0.18, 0]} />
        <meshStandardMaterial map={stoneTex} color="#6f583f" roughness={0.96} />
      </mesh>
      <mesh position={[-dir * 0.38, -0.34, 0.72]} rotation={[0.2, -0.4, 0.15]}>
        <dodecahedronGeometry args={[0.15, 0]} />
        <meshStandardMaterial map={stoneTex} color="#7a6248" roughness={0.96} />
      </mesh>
    </group>
  );
}

function GoalMathEmblem({
  symbol,
  glowColor,
}: {
  symbol: string;
  glowColor: string;
}) {
  const orbGroupRef = useRef<THREE.Group | null>(null);
  const mistInnerRef = useRef<THREE.Mesh | null>(null);
  const mistOuterRef = useRef<THREE.Mesh | null>(null);

  const tex = useMemo(
    () => createGoalEmblemTexture(symbol, glowColor),
    [symbol, glowColor]
  );
  const mistTex = useMemo(() => createOrbMistTexture('#fbbf24'), []);

  useEffect(() => {
    return () => {
      tex.dispose();
      mistTex.dispose();
    };
  }, [tex, mistTex]);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    if (orbGroupRef.current) {
      orbGroupRef.current.position.y = 1.15 + Math.sin(t * 2.2) * 0.08;
    }
    if (mistInnerRef.current) {
      mistInnerRef.current.rotation.y += delta * 0.55;
      mistInnerRef.current.rotation.z += delta * 0.25;
    }
    if (mistOuterRef.current) {
      mistOuterRef.current.rotation.y -= delta * 0.35;
      mistOuterRef.current.rotation.x += delta * 0.2;
    }
  });

  return (
    <group>
      {/* Glowing golden altar ring on the broken stone ledge */}
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.48, 0.66, 28]} />
        <meshBasicMaterial
          color="#f59e0b"
          transparent
          opacity={0.6}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Rising golden sparks beneath the orb */}
      <Sparkles
        count={36}
        position={[0, 0.62, 0]}
        scale={[1.15, 1.1, 1.15]}
        size={3}
        speed={0.85}
        opacity={0.85}
        color="#fde047"
      />

      {/* Translucent Mystical Orb with Swirling Mist & Math Symbol */}
      <group ref={orbGroupRef} position={[0, 1.15, 0]}>
        {/* Outer translucent crystal/energy sphere */}
        <mesh>
          <sphereGeometry args={[0.78, 32, 32]} />
          <meshStandardMaterial
            color="#fef3c7"
            emissive={glowColor}
            emissiveIntensity={0.35}
            transparent
            opacity={0.2}
            roughness={0.12}
            metalness={0.15}
            depthWrite={false}
          />
        </mesh>

        {/* Swirling mist layers inside the orb */}
        <mesh ref={mistInnerRef}>
          <sphereGeometry args={[0.68, 24, 24]} />
          <meshBasicMaterial
            map={mistTex}
            transparent
            opacity={0.65}
            blending={THREE.AdditiveBlending}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
        <mesh ref={mistOuterRef}>
          <sphereGeometry args={[0.73, 24, 24]} />
          <meshBasicMaterial
            map={mistTex}
            color={glowColor}
            transparent
            opacity={0.42}
            blending={THREE.AdditiveBlending}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>

        {/* Phase-specific mathematical formula floating at the core */}
        <mesh>
          <planeGeometry args={[1.28, 0.64]} />
          <meshBasicMaterial
            map={tex}
            transparent
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      </group>
    </group>
  );
}

export function FloatingIslands() {
  const currentLevelIndex = useGameStore((s) => s.currentLevelIndex);
  const friction = useGameStore((s) => s.friction);
  const status = useGameStore((s) => s.status);
  const audioEnabled = useGameStore((s) => s.audioEnabled);
  const failRun = useGameStore((s) => s.failRun);
  const level = getLevelByIndex(currentLevelIndex);
  const theme = WORLDS[level.worldId];
  const goalSymbol = LEVEL_GOAL_SYMBOLS[level.id] ?? 'sin(x)';

  const startX = getLaunchX(level);
  const goalX = level.domain[1] + 0.78;

  const stoneTex = useMemo(() => createAncientTempleStoneTexture(), []);

  useEffect(() => {
    return () => {
      stoneTex.dispose();
    };
  }, [stoneTex]);

  const handleTrapHit = () => {
    if (status === 'running') {
      failRun();
      playFailSound(audioEnabled);
    }
  };

  return (
    <group>
      {/* COMPACT BROKEN START LEDGE (Left) */}
      <RigidBody
        key={`${level.id}-start-${level.startY}-${startX}`}
        type="fixed"
        position={[startX, level.startY, 0]}
        colliders={false}
        friction={0.04}
        restitution={0.05}
      >
        <CuboidCollider
          args={[START_WIDTH / 2, 0.16, 1.35]}
          position={[START_CENTER, -0.16, 0]}
        />
        <CuboidCollider args={[0.18, 1.5, 1.35]} position={[-1.1, 1.0, 0]} />
        <group position={[START_CENTER, 0, 0]}>
          <BrokenLedgeVisual
            stoneTex={stoneTex}
            breakSide="left"
            width={START_WIDTH}
          />
        </group>
      </RigidBody>

      {/* COMPACT BROKEN GOAL LEDGE (Right) with level-specific math emblem */}
      <RigidBody
        key={`${level.id}-goal-${level.goalY}-${goalX}`}
        type="fixed"
        position={[goalX, level.goalY, 0]}
        colliders={false}
        friction={Math.max(0.65, friction)}
      >
        <CuboidCollider args={[0.98, 0.16, 1.35]} position={[0, -0.16, 0]} />
        <CuboidCollider args={[0.2, 1.5, 1.35]} position={[1.12, 1.0, 0]} />
        <BrokenLedgeVisual stoneTex={stoneTex} breakSide="right" />
        <GoalMathEmblem symbol={goalSymbol} glowColor={theme.accentColor} />
      </RigidBody>

      <Traps
        levelId={level.id}
        obstacles={level.obstacles ?? []}
        onHit={handleTrapHit}
      />
    </group>
  );
}
