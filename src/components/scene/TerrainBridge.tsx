import { useEffect, useMemo } from 'react';
import { Line } from '@react-three/drei';
import { RigidBody, TrimeshCollider } from '@react-three/rapier';
import * as THREE from 'three';
import {
  buildEvaluatedSegments,
  type EvaluatedSegment,
} from '../../core/piecewise';
import {
  clamp,
  createBridgeMeshData,
  sampleTerrainCurve,
} from '../../core/terrainGeometry';
import { getLevelByIndex, WORLDS } from '../../core/levels';
import { useGameStore } from '../../store/gameStore';
import { createStoneBridgeTexture } from './textures';

function heightAt(item: EvaluatedSegment, x: number): number {
  return clamp(item.evaluate(x) ?? item.anchorY, -6.5, 7.5);
}

/** Grip shown on the ends of the selected segment, drawn over the bridge. */
function EndHandle({
  position,
  dir,
}: {
  position: [number, number, number];
  dir: 1 | -1;
}) {
  return (
    <group position={position}>
      <mesh renderOrder={10}>
        <sphereGeometry args={[0.24, 20, 20]} />
        <meshBasicMaterial color="#1c0d04" depthTest={false} transparent />
      </mesh>
      <mesh renderOrder={11}>
        <sphereGeometry args={[0.18, 20, 20]} />
        <meshBasicMaterial color="#fde047" depthTest={false} transparent />
      </mesh>
      <mesh
        position={[dir * 0.42, 0, 0]}
        rotation={[0, 0, (-dir * Math.PI) / 2]}
        renderOrder={11}
      >
        <coneGeometry args={[0.14, 0.24, 16]} />
        <meshBasicMaterial color="#fde047" depthTest={false} transparent />
      </mesh>
    </group>
  );
}

function BridgeSegmentMesh({
  item,
  isSelected,
  isEditing,
  stoneTexture,
  worldGlow,
  friction,
  restitution,
  levelId,
}: {
  item: EvaluatedSegment;
  isSelected: boolean;
  isEditing: boolean;
  stoneTexture: THREE.CanvasTexture;
  worldGlow: string;
  friction: number;
  restitution: number;
  levelId: string;
}) {
  const { segment } = item;

  const meshData = useMemo(() => {
    const span = segment.xEnd - segment.xStart;
    const segmentsCount = Math.max(18, Math.round(span * 9));
    const samples = sampleTerrainCurve(
      (x) => item.evaluate(x) ?? item.anchorY,
      {
        xMin: segment.xStart,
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
  }, [item, segment.xStart, segment.xEnd]);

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

  const handles = isSelected && isEditing && (
    <>
      <EndHandle position={[segment.xStart, heightAt(item, segment.xStart), 0]} dir={-1} />
      <EndHandle position={[segment.xEnd, heightAt(item, segment.xEnd), 0]} dir={1} />
    </>
  );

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
        {handles}
      </group>
    );
  }

  const colliderKey = `${levelId}-${segment.id}-${segment.kind}-${segment.xStart}-${segment.xEnd}-${segment.a}-${segment.b}-${item.anchorY.toFixed(3)}-${segment.customExpr}-${friction}-${restitution}`;
  const railColor = isSelected ? '#fde047' : worldGlow;

  return (
    <group>
      {handles}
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
          levelId={level.id}
        />
      ))}
    </group>
  );
}
