import { useEffect, useMemo } from 'react';
import { Line } from '@react-three/drei';
import { RigidBody, TrimeshCollider } from '@react-three/rapier';
import * as THREE from 'three';
import { createSegmentMesh } from '../../core/bridge';
import { WORLDS, type LevelDef } from '../../core/levels';
import { evaluateSegments, type EvaluatedSegment } from '../../core/piecewise';
import type { BridgeMeshData } from '../../core/terrainGeometry';
import { useCurrentLevel, useGameStore } from '../../store/gameStore';
import { createStoneBridgeTexture } from './textures';
import { BridgeZones } from './BridgeZones';

const SELECTED_COLOR = '#fde047';

function useBridgeGeometry(mesh: BridgeMeshData): THREE.BufferGeometry {
  const geometry = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(mesh.positions, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(mesh.normals, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(mesh.uvs, 2));
    geo.setIndex(new THREE.BufferAttribute(mesh.indices, 1));
    geo.computeBoundingSphere();
    return geo;
  }, [mesh]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return geometry;
}

function GapVisual({
  mesh,
  isSelected,
  glow,
}: {
  mesh: BridgeMeshData;
  isSelected: boolean;
  glow: string;
}) {
  const geometry = useBridgeGeometry(mesh);
  return (
    <mesh geometry={geometry}>
      <meshBasicMaterial
        color={isSelected ? SELECTED_COLOR : glow}
        transparent
        opacity={isSelected ? 0.28 : 0.16}
        depthWrite={false}
      />
    </mesh>
  );
}

/** Losas y barandillas de un tramo, sin choques. */
export function SegmentVisual({
  mesh,
  isSelected,
  stoneTexture,
  glow,
}: {
  mesh: BridgeMeshData;
  isSelected: boolean;
  stoneTexture: THREE.Texture;
  glow: string;
}) {
  const geometry = useBridgeGeometry(mesh);
  return (
    <>
      <mesh geometry={geometry} castShadow receiveShadow>
        <meshStandardMaterial
          map={stoneTexture}
          color={isSelected ? '#fff2d6' : '#d6c3a5'}
          roughness={0.72}
          metalness={0.08}
        />
      </mesh>
      {[mesh.leftRail, mesh.rightRail].map((rail, i) => (
        <Line
          key={i}
          points={rail}
          color={isSelected ? SELECTED_COLOR : glow}
          lineWidth={isSelected ? 3.5 : 2}
          transparent
          opacity={isSelected ? 1 : 0.65}
        />
      ))}
    </>
  );
}

function BridgeSegment({
  item,
  level,
  isSelected,
  isRunning,
  stoneTexture,
  glow,
}: {
  item: EvaluatedSegment;
  level: LevelDef;
  isSelected: boolean;
  isRunning: boolean;
  stoneTexture: THREE.Texture;
  glow: string;
}) {
  const friction = useGameStore((s) => s.friction);
  const restitution = useGameStore((s) => s.restitution);
  const mesh = useMemo(() => createSegmentMesh(item, level), [item, level]);

  if (item.segment.kind === 'gap') {
    return <GapVisual mesh={mesh} isSelected={isSelected} glow={glow} />;
  }

  return (
    <group>
      <SegmentVisual
        mesh={mesh}
        isSelected={isSelected}
        glow={glow}
        stoneTexture={stoneTexture}
      />
      {/* Solo choca durante el tiro: rehacerlo a cada retoque es caro */}
      {isRunning && (
        <RigidBody
          type="fixed"
          colliders={false}
          friction={friction}
          restitution={restitution}
        >
          <TrimeshCollider args={[mesh.positions, mesh.indices]} />
        </RigidBody>
      )}
    </group>
  );
}

export function TerrainBridge() {
  const segments = useGameStore((s) => s.segments);
  const selectedIndex = useGameStore((s) => s.selectedSegmentIndex);
  const status = useGameStore((s) => s.status);
  const level = useCurrentLevel();

  const stoneTexture = useMemo(() => createStoneBridgeTexture(), []);
  useEffect(() => () => stoneTexture.dispose(), [stoneTexture]);

  const canEdit = status === 'idle' || status === 'failed';

  return (
    <group>
      {evaluateSegments(segments)
        .filter(({ segment }) => canEdit || segment.kind !== 'gap')
        .map((item) => (
          <BridgeSegment
            key={`${level.id}-${item.segment.id}`}
            item={item}
            level={level}
            isSelected={item.index === selectedIndex}
            isRunning={status === 'running'}
            stoneTexture={stoneTexture}
            glow={WORLDS[level.worldId].bridgeGlow}
          />
        ))}
      <BridgeZones />
    </group>
  );
}
