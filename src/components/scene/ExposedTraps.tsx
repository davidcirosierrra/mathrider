import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import type { ObstacleDef } from '../../core/levels';
import { evaluateSegments } from '../../core/piecewise';
import { getExposedOutlines, type TrapPoint } from '../../core/trapContact';
import { WALL_DEPTH } from '../../core/world';
import { useGameStore } from '../../store/gameStore';

/** Lo justo para cubrir la piedra sin tocarla. */
const DEPTH = WALL_DEPTH + 0.12;

function ExposedPart({ outline }: { outline: TrapPoint[] }) {
  const geometry = useMemo(() => {
    const shape = new THREE.Shape(
      outline.map(({ x, y }) => new THREE.Vector2(x, y))
    );
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: DEPTH,
      bevelEnabled: false,
    });
    geo.translate(0, 0.02, -DEPTH / 2);
    return geo;
  }, [outline]);
  useEffect(() => () => geometry.dispose(), [geometry]);

  return (
    <mesh geometry={geometry}>
      <meshBasicMaterial
        color="#ff2a17"
        transparent
        opacity={0.8}
        depthWrite={false}
      />
    </mesh>
  );
}

/** Enciende lo que asoma de las trampas que atraviesan un tramo, al editar. */
export function ExposedTraps({ obstacles }: { obstacles: ObstacleDef[] }) {
  const segments = useGameStore((s) => s.segments);
  const isEditing = useGameStore((s) => s.status === 'idle');
  const outlines = useMemo(() => {
    const bridge = evaluateSegments(segments);
    return obstacles.flatMap((obs) => getExposedOutlines(obs, bridge));
  }, [obstacles, segments]);

  if (!isEditing) return null;
  return outlines.map((outline, i) => (
    <ExposedPart key={i} outline={outline} />
  ));
}
