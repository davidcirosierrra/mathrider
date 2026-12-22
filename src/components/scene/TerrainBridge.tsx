import { useEffect, useMemo } from 'react';
import { Line } from '@react-three/drei';
import { RigidBody, TrimeshCollider } from '@react-three/rapier';
import * as THREE from 'three';
import {
  buildEvaluatedSegments,
  getOrigin,
  type EvaluatedSegment,
} from '../../core/piecewise';
import {
  createBridgeMeshData,
  sampleTerrainCurve,
} from '../../core/terrainGeometry';
import { getSolidStart } from '../../core/launchPad';
import { getLevelByIndex, WORLDS, type LevelDef } from '../../core/levels';
import { useGameStore } from '../../store/gameStore';
import { createStoneBridgeTexture } from './textures';

function BridgeSegmentMesh({
  item,
  isSelected,
  isEditing,
  stoneTexture,
  worldGlow,
  friction,
  restitution,
  level,
}: {
  item: EvaluatedSegment;
  isSelected: boolean;
  isEditing: boolean;
  stoneTexture: THREE.CanvasTexture;
  worldGlow: string;
  friction: number;
  restitution: number;
  level: LevelDef;
}) {
  const { segment } = item;

  const meshData = useMemo(() => {
    const xMin = getSolidStart(item, level);
    const span = segment.xEnd - xMin;
    const segmentsCount = Math.max(18, Math.round(span * 9));
    const samples = sampleTerrainCurve(
      (x) => item.evaluate(x) ?? item.anchorY,
      {
        xMin,
        xMax: segment.xEnd,
        segments: segmentsCount,
        yMin: -6.5,
        yMax: 7.5,
      }
    );

    return createBridgeMeshData(samples, {
      width: 2.5,
      thickness: 0.22,
    });
  }, [item, level, segment.xEnd]);

  const geometry = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute(
      'position',
      new THREE.BufferAttribute(meshData.positions, 3)
    );
    geo.setAttribute('normal', new THREE.BufferAttribute(meshData.normals, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(meshData.uvs, 2));
    geo.setIndex(new THREE.BufferAttribute(meshData.indices, 1));
    geo.computeBoundingSphere();
    return geo;
  }, [meshData]);

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  if (segment.kind === 'gap') {
    if (!isEditing) return null;
    return (
      <group>
        <mesh geometry={geometry}>
          <meshBasicMaterial
            color={isSelected ? '#fde047' : worldGlow}
            transparent
            opacity={isSelected ? 0.28 : 0.16}
            depthWrite={false}
          />
        </mesh>
      </group>
    );
  }

  const colliderKey = `${level.id}-${segment.id}-${segment.kind}-${segment.xStart}-${segment.xEnd}-${getOrigin(segment)}-${segment.a}-${segment.b}-${item.anchorY.toFixed(3)}-${segment.customExpr}-${friction}-${restitution}`;
  const railColor = isSelected ? '#fde047' : worldGlow;

  return (
    <group>
      <RigidBody
        key={colliderKey}
        type="fixed"
        colliders={false}
        friction={friction}
        restitution={restitution}
      >
        <TrimeshCollider args={[meshData.positions, meshData.indices]} />
        <mesh geometry={geometry} castShadow receiveShadow>
          <meshStandardMaterial
            map={stoneTexture}
            color={isSelected ? '#fff2d6' : '#d6c3a5'}
            roughness={0.72}
            metalness={0.08}
          />
        </mesh>
      </RigidBody>

      {meshData.leftRail.length > 1 && (
        <Line
          points={meshData.leftRail}
          color={railColor}
          lineWidth={isSelected ? 3.5 : 2}
          transparent
          opacity={isSelected ? 1 : 0.65}
        />
      )}
      {meshData.rightRail.length > 1 && (
        <Line
          points={meshData.rightRail}
          color={railColor}
          lineWidth={isSelected ? 3.5 : 2}
          transparent
          opacity={isSelected ? 1 : 0.65}
        />
      )}
    </group>
  );
}

export function TerrainBridge() {
  const segments = useGameStore((s) => s.segments);
  const selectedSegmentIndex = useGameStore((s) => s.selectedSegmentIndex);
  const currentLevelIndex = useGameStore((s) => s.currentLevelIndex);
  const status = useGameStore((s) => s.status);
  const friction = useGameStore((s) => s.friction);
  const restitution = useGameStore((s) => s.restitution);

  const level = getLevelByIndex(currentLevelIndex);
  const theme = WORLDS[level.worldId];

  const stoneTexture = useMemo(() => createStoneBridgeTexture(), []);
  useEffect(() => {
    return () => {
      stoneTexture.dispose();
    };
  }, [stoneTexture]);

  const evaluated = useMemo(() => buildEvaluatedSegments(segments), [segments]);

  return (
    <group>
      {evaluated.map((item) => (
        <BridgeSegmentMesh
          key={`${level.id}-${item.segment.id}`}
          item={item}
          isSelected={item.index === selectedSegmentIndex}
          isEditing={status !== 'running' && status !== 'won'}
          stoneTexture={stoneTexture}
          worldGlow={theme.bridgeGlow}
          friction={friction}
          restitution={restitution}
          level={level}
        />
      ))}
    </group>
  );
}
