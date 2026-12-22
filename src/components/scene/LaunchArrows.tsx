import * as THREE from 'three';
import { launchArrows, MAX_ARROWS } from '../../core/physicsControls';

const COLOR = '#67e8f9';
const GHOST_OPACITY = 0.2;

function createChevron(): THREE.ShapeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-0.2, 0.36);
  shape.lineTo(0.02, 0.36);
  shape.lineTo(0.28, 0);
  shape.lineTo(0.02, -0.36);
  shape.lineTo(-0.2, -0.36);
  shape.lineTo(0.06, 0);
  shape.closePath();
  return new THREE.ShapeGeometry(shape);
}

const chevron = createChevron();

/** Fila de puntas en la dirección del tiro: cuantas más, más fuerza. */
export function LaunchArrows({
  origin,
  speed,
  angle,
  isGhost = false,
}: {
  origin: [number, number];
  speed: number;
  angle: number;
  isGhost?: boolean;
}) {
  return (
    <group position={[...origin, 0]} rotation={[0, 0, angle]}>
      {launchArrows(speed).map(({ distance, strength }, i) => {
        const opacity = isGhost
          ? GHOST_OPACITY
          : 0.4 + (0.45 * i) / (MAX_ARROWS - 1);
        return (
          <mesh
            key={i}
            geometry={chevron}
            dispose={null}
            position={[distance, 0, 0]}
            // Por delante del puente, del orbe y de las trampas
            renderOrder={isGhost ? 20 : 21}
          >
            <meshBasicMaterial
              color={COLOR}
              transparent
              opacity={opacity * strength}
              depthTest={false}
              depthWrite={false}
              toneMapped={false}
              side={THREE.DoubleSide}
            />
          </mesh>
        );
      })}
    </group>
  );
}
