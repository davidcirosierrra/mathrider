import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getSolidStart } from '../../core/launchPad';
import type { LevelDef } from '../../core/levels';
import { evaluateSegments, type EvaluatedSegment } from '../../core/piecewise';
import {
  BRIDGE_WIDTH,
  createBridgeMeshData,
  sampleTerrainCurve,
} from '../../core/terrainGeometry';
import type { ZoneDef, ZoneKind } from '../../core/zones';
import { useCurrentLevel, useGameStore } from '../../store/gameStore';
import {
  CONSTANTS_TILES,
  createConstantsTexture,
  createResinTexture,
} from './textures';

/** Lo justo por encima del puente para que no parpadeen juntos. */
const RAISE = 0.05;
const MIN_WIDTH = 0.05;
const CONSTANTS_SPEED = 0.9 / CONSTANTS_TILES;

function createStrip(
  item: EvaluatedSegment,
  zone: ZoneDef,
  level: LevelDef
): THREE.BufferGeometry | null {
  if (item.segment.kind === 'gap') return null;
  const xMin = Math.max(zone.xStart, getSolidStart(item, level));
  const xMax = Math.min(zone.xEnd, item.segment.xEnd);
  if (xMax - xMin < MIN_WIDTH) return null;
  const samples = sampleTerrainCurve(
    (x) => (item.evaluate(x) ?? item.anchorY) + RAISE,
    { xMin, xMax, segments: Math.max(4, Math.round((xMax - xMin) * 9)) }
  );
  const mesh = createBridgeMeshData(samples, {
    width: BRIDGE_WIDTH - 0.24,
    thickness: 0.04,
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    'position',
    new THREE.BufferAttribute(mesh.positions, 3)
  );
  geometry.setAttribute('normal', new THREE.BufferAttribute(mesh.normals, 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(mesh.uvs, 2));
  geometry.setIndex(new THREE.BufferAttribute(mesh.indices, 1));
  return geometry;
}

function Strip({
  geometry,
  kind,
  texture,
}: {
  geometry: THREE.BufferGeometry;
  kind: ZoneKind;
  texture: THREE.Texture;
}) {
  const constantsRef = useRef<THREE.MeshBasicMaterial>(null);
  useEffect(() => () => geometry.dispose(), [geometry]);

  // Las constantes corren hacia donde empujan
  useFrame(({ clock }) => {
    const offset = constantsRef.current?.map?.offset;
    if (offset) offset.x = -((clock.elapsedTime * CONSTANTS_SPEED) % 1);
  });

  return (
    <mesh geometry={geometry}>
      {kind === 'boost' ? (
        <meshBasicMaterial
          ref={constantsRef}
          map={texture}
          toneMapped={false}
        />
      ) : (
        <meshStandardMaterial
          map={texture}
          roughness={0.12}
          metalness={0.1}
          emissive="#7a3d00"
          emissiveIntensity={0.55}
        />
      )}
    </mesh>
  );
}

/** Resina y constantes: franjas fijas de la fase, pintadas sobre el puente. */
export function BridgeZones() {
  const segments = useGameStore((s) => s.segments);
  const level = useCurrentLevel();
  const textures = useMemo(
    () => ({ boost: createConstantsTexture(), sticky: createResinTexture() }),
    []
  );
  useEffect(
    () => () => {
      textures.boost.dispose();
      textures.sticky.dispose();
    },
    [textures]
  );

  const strips = useMemo(
    () =>
      evaluateSegments(segments).flatMap((item) =>
        (level.zones ?? []).flatMap((zone) => {
          const geometry = createStrip(item, zone, level);
          return geometry
            ? [
                {
                  key: `${zone.xStart}-${item.index}`,
                  kind: zone.kind,
                  geometry,
                },
              ]
            : [];
        })
      ),
    [segments, level]
  );

  return (
    <>
      {strips.map(({ key, kind, geometry }) => (
        <Strip
          key={key}
          geometry={geometry}
          kind={kind}
          texture={textures[kind]}
        />
      ))}
    </>
  );
}
