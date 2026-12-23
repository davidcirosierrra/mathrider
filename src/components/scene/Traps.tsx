import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  BallCollider,
  CuboidCollider,
  RigidBody,
  useBeforePhysicsStep,
  type RapierRigidBody,
} from '@react-three/rapier';
import * as THREE from 'three';
import type { ObstacleDef } from '../../core/levels';
import { evaluateSegments } from '../../core/piecewise';
import { PHYSICS_STEP } from '../../core/run';
import {
  BLADE_BOX,
  BLADE_HEIGHT,
  BLADE_THICKNESS,
  BLADE_TRAVEL,
  BLADE_WIDTH,
  COLUMN_BOX,
  COLUMN_HEIGHT,
  COLUMN_WIDTH,
  getTrapY,
  isMovingTrap,
  SAW_RADIUS,
  WALL_BOX,
  WALL_DEPTH,
  WALL_HEIGHT,
  WALL_WIDTH,
} from '../../core/world';
import { useGameStore } from '../../store/gameStore';
import {
  createChainTexture,
  createEngravedBronzeTexture,
  createOldWoodTexture,
  createRustedIronTexture,
  createSawbladeTexture,
  createStoneBridgeTexture,
} from './textures';

const SAW_OFFSET_Z = 0.7;
// The bridge is 2.5 wide, so supports at +/- this depth stand clear of it.
const SUPPORT_Z = 1.5;

/** Mueve una trampa al ritmo de la física, igual en cualquier móvil. */
function useTrapMotion(obs: ObstacleDef) {
  const segments = useGameStore((s) => s.segments);
  const bodyRef = useRef<RapierRigidBody | null>(null);
  const time = useRef(0);
  const getY = () => getTrapY(obs, time.current, evaluateSegments(segments));

  useBeforePhysicsStep(() => {
    if (!isMovingTrap(obs)) return;
    time.current += PHYSICS_STEP;
    bodyRef.current?.setNextKinematicTranslation({
      x: obs.x,
      y: getY(),
      z: 0,
    });
  });
  return { bodyRef, getY };
}

function createTrapTextures() {
  const wall = createStoneBridgeTexture(false);
  wall.wrapT = THREE.RepeatWrapping;
  wall.repeat.set(0.37, 0.9);

  // ExtrudeGeometry UVs are shape coordinates, so map [-r, r] to [0, 1].
  const saw = createSawbladeTexture();
  saw.repeat.set(0.5 / SAW_RADIUS, 0.5 / SAW_RADIUS);
  saw.offset.set(0.5, 0.5);

  const chain = createChainTexture();
  chain.repeat.set(1, 24);

  return {
    wall,
    saw,
    chain,
    iron: createRustedIronTexture(),
    bronze: createEngravedBronzeTexture(),
    wood: createOldWoodTexture(),
  };
}

type TrapTextures = ReturnType<typeof createTrapTextures>;

function createSawGeometry(): THREE.BufferGeometry {
  const teeth = 16;
  const root = SAW_RADIUS * 0.8;
  const shape = new THREE.Shape();
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * Math.PI * 2;
    const step = (Math.PI * 2) / teeth;
    const tip = a + step * 0.12;
    if (i === 0) shape.moveTo(Math.cos(a) * root, Math.sin(a) * root);
    shape.lineTo(Math.cos(tip) * SAW_RADIUS, Math.sin(tip) * SAW_RADIUS);
    shape.lineTo(
      Math.cos(a + step * 0.62) * root * 1.03,
      Math.sin(a + step * 0.62) * root * 1.03
    );
    shape.lineTo(Math.cos(a + step) * root, Math.sin(a + step) * root);
  }
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.1,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.02,
    bevelOffset: -0.02,
    bevelSegments: 1,
  });
  geo.translate(0, 0, -0.05);
  return geo;
}

/** Ruined masonry chunk whose highest course sits at y = 0. */
function createBrokenWallGeometry(): THREE.BufferGeometry {
  const w = WALL_WIDTH / 2;
  const h = WALL_HEIGHT;
  const outline: [number, number][] = [
    [-w, -0.22],
    [-w + 0.24, -0.2],
    [-w + 0.27, 0],
    [0.08, -0.02],
    [0.12, -0.14],
    [0.34, -0.11],
    [0.38, -0.3],
    [w, -0.34],
    [w + 0.03, -1.15],
    [w - 0.1, -1.3],
    [w, -1.75],
    [w - 0.2, -2.05],
    [w - 0.16, -2.4],
    [0.16, -2.5],
    [0.08, -h],
    [-0.2, -h + 0.18],
    [-0.26, -2.45],
    [-w + 0.12, -2.3],
    [-w + 0.06, -1.7],
    [-w, -1.55],
    [-w + 0.05, -0.9],
  ];
  const shape = new THREE.Shape(
    outline.map(([x, y]) => new THREE.Vector2(x, y))
  );
  shape.holes.push(
    new THREE.Path(
      [
        [-0.2, -0.95],
        [-0.16, -1.42],
        [0.05, -1.5],
        [0.24, -1.36],
        [0.2, -1.0],
        [0.02, -0.84],
      ].map(([x, y]) => new THREE.Vector2(x, y))
    )
  );
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: WALL_DEPTH,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.025,
    bevelOffset: -0.025,
    bevelSegments: 1,
  });
  geo.translate(0, 0, -WALL_DEPTH / 2);
  return geo;
}

/** Slanted guillotine blade spanning the bridge; its lowest point sits at y = 0. */
function createBladeGeometry(): {
  body: THREE.BufferGeometry;
  edge: THREE.BufferGeometry;
} {
  const w = BLADE_WIDTH / 2;
  const extrude = (points: [number, number][], depth: number) => {
    const geo = new THREE.ExtrudeGeometry(
      new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y))),
      { depth, bevelEnabled: false }
    );
    geo.translate(0, 0, -depth / 2);
    geo.rotateY(Math.PI / 2);
    return geo;
  };
  return {
    body: extrude(
      [
        [-w, 0.16],
        [w, 0.4],
        [w, BLADE_HEIGHT],
        [-w, BLADE_HEIGHT],
      ],
      BLADE_THICKNESS
    ),
    edge: extrude(
      [
        [-w, 0],
        [w, 0.24],
        [w, 0.4],
        [-w, 0.16],
      ],
      BLADE_THICKNESS / 2
    ),
  };
}

function Chain({
  tex,
  position,
}: {
  tex: THREE.Texture;
  position: [number, number, number];
}) {
  const length = 12;
  return (
    <mesh position={[position[0], position[1] + length / 2, position[2]]}>
      <planeGeometry args={[0.16, length]} />
      <meshStandardMaterial
        map={tex}
        alphaTest={0.5}
        side={THREE.DoubleSide}
        roughness={0.8}
      />
    </mesh>
  );
}

function Sawblade({
  obs,
  tex,
  onHit,
}: {
  obs: ObstacleDef;
  tex: TrapTextures;
  onHit: () => void;
}) {
  const bladeRef = useRef<THREE.Group | null>(null);
  const { bodyRef } = useTrapMotion(obs);
  const position = useMemo<[number, number, number]>(
    () => [obs.x, obs.y, 0],
    [obs.x, obs.y]
  );
  const geometry = useMemo(() => createSawGeometry(), []);
  useEffect(() => () => geometry.dispose(), [geometry]);

  useFrame((_, delta) => {
    if (bladeRef.current) bladeRef.current.rotation.z += delta * 3.8;
  });

  return (
    <RigidBody
      ref={bodyRef}
      type={isMovingTrap(obs) ? 'kinematicPosition' : 'fixed'}
      position={position}
      colliders={false}
      onCollisionEnter={onHit}
    >
      <BallCollider args={[SAW_RADIUS]} />
      <group ref={bladeRef}>
        {[-1, 1].map((side) => (
          <mesh
            key={side}
            geometry={geometry}
            position={[0, 0, side * SAW_OFFSET_Z]}
            castShadow
          >
            <meshStandardMaterial
              map={tex.saw}
              metalness={0.15}
              roughness={0.55}
            />
          </mesh>
        ))}
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.3, 0.3, SAW_OFFSET_Z * 2, 10]} />
          <meshStandardMaterial
            map={tex.iron}
            color="#b59a7c"
            roughness={0.75}
          />
        </mesh>
        {/* Spikes fill the gap between both blades */}
        {Array.from({ length: 12 }, (_, i) => {
          const angle = (i / 12) * Math.PI * 2;
          return (
            <mesh
              key={i}
              position={[
                Math.cos(angle) * 0.44,
                Math.sin(angle) * 0.44,
                ((i % 3) - 1) * 0.36,
              ]}
              rotation={[0, 0, angle - Math.PI / 2]}
            >
              <coneGeometry args={[0.09, 0.34, 6]} />
              <meshStandardMaterial
                map={tex.iron}
                color="#e8dcc6"
                roughness={0.6}
              />
            </mesh>
          );
        })}
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.09, 0.09, SUPPORT_Z * 2 + 0.1, 8]} />
          <meshStandardMaterial map={tex.iron} roughness={0.8} />
        </mesh>
      </group>
      {[-1, 1].map((side) => (
        <Chain key={side} tex={tex.chain} position={[0, 0, side * SUPPORT_Z]} />
      ))}
    </RigidBody>
  );
}

function BrokenWall({
  obs,
  tex,
  onHit,
}: {
  obs: ObstacleDef;
  tex: TrapTextures;
  onHit: () => void;
}) {
  const geometry = useMemo(() => createBrokenWallGeometry(), []);
  useEffect(() => () => geometry.dispose(), [geometry]);

  return (
    <RigidBody
      type="fixed"
      position={[obs.x, obs.y, 0]}
      colliders={false}
      onCollisionEnter={onHit}
    >
      <CuboidCollider args={WALL_BOX.half} position={WALL_BOX.at} />
      <mesh geometry={geometry} castShadow receiveShadow>
        <meshStandardMaterial
          map={tex.wall}
          color="#f5e6cc"
          roughness={0.85}
          metalness={0.04}
        />
      </mesh>
    </RigidBody>
  );
}

function Guillotine({
  obs,
  tex,
  onHit,
}: {
  obs: ObstacleDef;
  tex: TrapTextures;
  onHit: () => void;
}) {
  const { bodyRef, getY } = useTrapMotion(obs);
  const ropeRef = useRef<THREE.Mesh | null>(null);
  const blade = useMemo(() => createBladeGeometry(), []);
  const initialPosition = useMemo<[number, number, number]>(
    () => [obs.x, obs.y, 0],
    [obs.x, obs.y]
  );
  useEffect(
    () => () => {
      blade.body.dispose();
      blade.edge.dispose();
    },
    [blade]
  );

  const beamY = obs.y + BLADE_HEIGHT + 0.6;

  useFrame(() => {
    if (!ropeRef.current) return;
    const length = beamY - (getY() + BLADE_HEIGHT);
    ropeRef.current.scale.y = length;
    ropeRef.current.position.y = beamY - length / 2;
  });

  const postHeight = BLADE_HEIGHT + BLADE_TRAVEL + 1;

  return (
    <group>
      <RigidBody
        ref={bodyRef}
        type="kinematicPosition"
        position={initialPosition}
        colliders={false}
        onCollisionEnter={onHit}
      >
        <CuboidCollider args={BLADE_BOX.half} position={BLADE_BOX.at} />
        <mesh geometry={blade.body} castShadow>
          <meshStandardMaterial
            map={tex.iron}
            metalness={0.15}
            roughness={0.6}
          />
        </mesh>
        <mesh geometry={blade.edge} castShadow>
          <meshStandardMaterial
            color="#d8d2c4"
            metalness={0.2}
            roughness={0.35}
          />
        </mesh>
        <mesh position={[0, BLADE_HEIGHT, 0]} castShadow>
          <boxGeometry args={[0.3, 0.2, BLADE_WIDTH + 0.1]} />
          <meshStandardMaterial
            map={tex.bronze}
            metalness={0.2}
            roughness={0.5}
          />
        </mesh>
      </RigidBody>

      <mesh ref={ropeRef} position={[obs.x, beamY, 0]}>
        <cylinderGeometry args={[0.035, 0.035, 1, 6]} />
        <meshStandardMaterial color="#8a6a3c" roughness={1} />
      </mesh>

      {[-1, 1].map((side) => (
        <group key={side}>
          {/* Paired rails: the blade stays visible in the slot from the side view */}
          {[-1, 1].map((rail) => (
            <mesh
              key={rail}
              position={[
                obs.x + rail * 0.27,
                beamY - postHeight / 2,
                side * SUPPORT_Z,
              ]}
              castShadow
              receiveShadow
            >
              <boxGeometry args={[0.15, postHeight, 0.2]} />
              <meshStandardMaterial map={tex.wood} roughness={0.9} />
            </mesh>
          ))}
          <Chain
            tex={tex.chain}
            position={[obs.x, beamY + 0.1, side * SUPPORT_Z]}
          />
        </group>
      ))}
      <mesh position={[obs.x, beamY + 0.1, 0]} castShadow>
        <boxGeometry args={[0.75, 0.28, SUPPORT_Z * 2 + 0.4]} />
        <meshStandardMaterial map={tex.wood} roughness={0.9} />
      </mesh>
    </group>
  );
}

/** Columna de piedra que cuelga del techo y acaba en punta rota. */
function createColumnGeometry(): THREE.BufferGeometry {
  const w = COLUMN_WIDTH / 2;
  const h = COLUMN_HEIGHT;
  const outline: [number, number][] = [
    [-w, h],
    [-w, 0.5],
    [-w + 0.1, 0.34],
    [-w + 0.08, 0.08],
    [-0.3, 0.12],
    [-0.12, 0],
    [0.16, 0.03],
    [0.26, 0.2],
    [w - 0.08, 0.16],
    [w - 0.04, 0.46],
    [w, 0.7],
    [w, h],
  ];
  const geo = new THREE.ExtrudeGeometry(
    new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y))),
    {
      depth: WALL_DEPTH,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.025,
      bevelOffset: -0.025,
      bevelSegments: 1,
    }
  );
  geo.translate(0, 0, -WALL_DEPTH / 2);
  return geo;
}

function Column({
  obs,
  tex,
  onHit,
}: {
  obs: ObstacleDef;
  tex: TrapTextures;
  onHit: () => void;
}) {
  const geometry = useMemo(() => createColumnGeometry(), []);
  useEffect(() => () => geometry.dispose(), [geometry]);

  return (
    <RigidBody
      type="fixed"
      position={[obs.x, obs.y, 0]}
      colliders={false}
      onCollisionEnter={onHit}
    >
      <CuboidCollider args={COLUMN_BOX.half} position={COLUMN_BOX.at} />
      <mesh geometry={geometry} castShadow receiveShadow>
        <meshStandardMaterial
          map={tex.wall}
          color="#f5e6cc"
          roughness={0.85}
          metalness={0.04}
        />
      </mesh>
      <mesh position={[0, 0.95, 0]} castShadow>
        <boxGeometry args={[COLUMN_WIDTH + 0.14, 0.2, WALL_DEPTH + 0.14]} />
        <meshStandardMaterial
          map={tex.bronze}
          metalness={0.2}
          roughness={0.5}
        />
      </mesh>
    </RigidBody>
  );
}

const TRAPS = {
  column: Column,
  sawblade: Sawblade,
  'broken-wall': BrokenWall,
  guillotine: Guillotine,
};

export function Traps({
  levelId,
  obstacles,
  onHit,
}: {
  levelId: string;
  obstacles: ObstacleDef[];
  onHit: () => void;
}) {
  const tex = useMemo(() => createTrapTextures(), []);
  useEffect(
    () => () => Object.values(tex).forEach((texture) => texture.dispose()),
    [tex]
  );

  return (
    <>
      {obstacles.map((obs, idx) => {
        const Trap = TRAPS[obs.kind];
        return (
          <Trap
            key={`${levelId}-trap-${idx}`}
            obs={obs}
            tex={tex}
            onHit={onHit}
          />
        );
      })}
    </>
  );
}
