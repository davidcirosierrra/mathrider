import { useEffect, useMemo, useRef } from 'react';
import { Outlines } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import {
  BallCollider,
  CuboidCollider,
  RigidBody,
  useBeforePhysicsStep,
  type CollisionEnterPayload,
  type RapierRigidBody,
} from '@react-three/rapier';
import * as THREE from 'three';
import type { ObstacleDef, WorldId } from '../../core/levels';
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
import { getContactPoint } from '../../core/trapContact';
import { useCurrentLevel, useGameStore } from '../../store/gameStore';
import { playCrashSound } from '../../utils/sound';
import { CrashFlash } from './CrashFlash';
import { useCutGlow } from './cutGlow';
import {
  createChainTexture,
  createEngravedBronzeTexture,
  createOldWoodTexture,
  createRustedIronTexture,
  createSawbladeTexture,
} from './textures';
import {
  applyTrapLight,
  applyTrapUvs,
  COLUMN_RANGE,
  createTrapStoneTexture,
  createVinesTexture,
  GROWTH,
  VINES_RIM,
  WALL_RANGE,
} from './trapTextures';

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

const WALL_VINES = 3.4;
const COLUMN_VINES = 6;

function createTrapTextures(worldId: WorldId) {
  // ExtrudeGeometry UVs are shape coordinates, so map [-r, r] to [0, 1].
  const saw = createSawbladeTexture();
  saw.repeat.set(0.5 / SAW_RADIUS, 0.5 / SAW_RADIUS);
  saw.offset.set(0.5, 0.5);

  const chain = createChainTexture();
  chain.repeat.set(1, 24);

  return {
    wall: createTrapStoneTexture(worldId, WALL_RANGE, [-0.3]),
    column: createTrapStoneTexture(worldId, COLUMN_RANGE, [1.75, 5.2]),
    outline: GROWTH[worldId].outline,
    wallVines: createVinesTexture(worldId, WALL_VINES, 8, true),
    columnVines: createVinesTexture(worldId, COLUMN_VINES, 11, false),
    saw,
    chain,
    iron: createRustedIronTexture(),
    bronze: createEngravedBronzeTexture(),
    wood: createOldWoodTexture(),
  };
}

type TrapTextures = ReturnType<typeof createTrapTextures>;

interface TrapProps {
  obs: ObstacleDef;
  tex: TrapTextures;
  /** Contra esta chocó el último tiro. */
  isHit: boolean;
  onHit: (payload: CollisionEnterPayload) => void;
}

const DANGER = '#ef2b1d';

/** Tiñe de rojo el material de la trampa del choque. */
const hitGlow = (isHit: boolean) => ({
  color: isHit ? '#ff6a55' : '#ffffff',
  emissive: isHit ? DANGER : '#000000',
  emissiveIntensity: isHit ? 0.45 : 0,
});

/** Contorno fino del tono más oscuro del mundo; la luz ya está en la piedra. */
function TrapOutline({ color, isHit }: { color: string; isHit: boolean }) {
  return (
    // Con `screenspace`, pese al nombre, el grosor va en unidades de la escena
    <Outlines screenspace thickness={0.045} color={isHit ? '#5c0a05' : color} />
  );
}

/** Lianas sobre la cara de delante. No chocan: son solo dibujo. */
function Vines({
  tex,
  top,
  height,
  z = WALL_DEPTH / 2 + 0.06,
  width = 1.5,
}: {
  tex: THREE.Texture;
  top: number;
  height: number;
  z?: number;
  width?: number;
}) {
  return (
    <mesh position={[0, top - height / 2, z]}>
      <planeGeometry args={[width, height]} />
      <meshStandardMaterial
        map={tex}
        transparent
        depthWrite={false}
        roughness={1}
      />
    </mesh>
  );
}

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

/**
 * Muro en ruinas. Por arriba y por los lados altos sigue su caja de choque:
 * nada de lo que mata puede quedar sin dibujar.
 */
function createBrokenWallGeometry(): THREE.BufferGeometry {
  const w = WALL_WIDTH / 2;
  const h = WALL_HEIGHT;
  const outline: [number, number][] = [
    [-w, -0.05],
    [-w + 0.05, 0],
    [-0.12, 0],
    [-0.08, -0.05],
    [0.02, -0.04],
    [0.06, 0],
    [w - 0.07, 0],
    [w, -0.06],
    [w, -1.15],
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
    [-w, -0.9],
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
  applyTrapUvs(geo, WALL_RANGE);
  applyTrapLight(geo);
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

function Sawblade({ obs, tex, isHit, onHit }: TrapProps) {
  const bladeRef = useRef<THREE.Group | null>(null);
  const { bodyRef } = useTrapMotion(obs);
  const cut = useCutGlow(obs);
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
              metalness={0.1}
              roughness={0.45}
              {...hitGlow(isHit)}
              {...cut}
            />
            <TrapOutline color={tex.outline} isHit={isHit} />
          </mesh>
        ))}
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.3, 0.3, SAW_OFFSET_Z * 2, 10]} />
          <meshStandardMaterial
            map={tex.iron}
            color="#dcdce0"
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
                color="#ffffff"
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

function BrokenWall({ obs, tex, isHit, onHit }: TrapProps) {
  const cut = useCutGlow(obs);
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
          bumpMap={tex.wall}
          bumpScale={4}
          vertexColors
          roughness={0.9}
          {...hitGlow(isHit)}
          {...cut}
        />
        <TrapOutline color={tex.outline} isHit={isHit} />
      </mesh>
      <Vines tex={tex.wallVines} top={VINES_RIM - 0.04} height={WALL_VINES} />
    </RigidBody>
  );
}

function Guillotine({ obs, tex, isHit, onHit }: TrapProps) {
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
            metalness={0.1}
            roughness={0.5}
            {...hitGlow(isHit)}
          />
          <TrapOutline color={tex.outline} isHit={isHit} />
        </mesh>
        <mesh geometry={blade.edge} castShadow>
          <meshStandardMaterial
            metalness={0.1}
            roughness={0.35}
            {...hitGlow(isHit)}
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
              <TrapOutline color={tex.outline} isHit={false} />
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
        <TrapOutline color={tex.outline} isHit={false} />
      </mesh>
      <group position={[obs.x, beamY, 0]}>
        <Vines
          tex={tex.wallVines}
          top={0.2}
          height={2.4}
          width={0.95}
          z={SUPPORT_Z + 0.3}
        />
      </group>
    </group>
  );
}

/** Columna que cuelga del techo; por abajo sigue su caja, como el muro. */
function createColumnGeometry(): THREE.BufferGeometry {
  const w = COLUMN_WIDTH / 2;
  const h = COLUMN_HEIGHT;
  const outline: [number, number][] = [
    [-w, h],
    [-w, 0.06],
    [-w + 0.06, 0],
    [-0.2, 0],
    [-0.14, 0.05],
    [-0.02, 0.04],
    [0.03, 0],
    [w - 0.05, 0],
    [w, 0.05],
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
  applyTrapUvs(geo, COLUMN_RANGE);
  applyTrapLight(geo);
  return geo;
}

function Column({ obs, tex, isHit, onHit }: TrapProps) {
  const cut = useCutGlow(obs);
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
          map={tex.column}
          bumpMap={tex.column}
          bumpScale={4}
          vertexColors
          roughness={0.9}
          {...hitGlow(isHit)}
          {...cut}
        />
        <TrapOutline color={tex.outline} isHit={isHit} />
      </mesh>
      <mesh position={[0, 0.95, 0]} castShadow>
        <boxGeometry args={[COLUMN_WIDTH + 0.14, 0.2, WALL_DEPTH + 0.14]} />
        <meshStandardMaterial
          map={tex.bronze}
          metalness={0.2}
          roughness={0.5}
        />
      </mesh>
      {/* Acaban antes que la piedra: el borde que mata queda a la vista */}
      <Vines
        tex={tex.columnVines}
        top={COLUMN_VINES + 0.15}
        height={COLUMN_VINES}
        z={WALL_DEPTH / 2 + 0.1}
      />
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
}: {
  levelId: string;
  obstacles: ObstacleDef[];
}) {
  const { worldId } = useCurrentLevel();
  const tex = useMemo(() => createTrapTextures(worldId), [worldId]);
  useEffect(
    () => () =>
      Object.values(tex).forEach((item) => {
        if (item instanceof THREE.Texture) item.dispose();
      }),
    [tex]
  );
  const hitIndex = useGameStore((s) => s.crash?.obstacle);

  const handleHit = (index: number, payload: CollisionEnterPayload) => {
    const ball = payload.other.rigidBody?.translation();
    const trap = payload.target.rigidBody?.translation();
    // El store y no el render: puede haber acabado en este mismo fotograma
    const { status, crashRun } = useGameStore.getState();
    if (status !== 'running' || !ball || !trap) return;
    const point = getContactPoint(obstacles[index]!, trap.y, ball);
    crashRun({ obstacle: index, ...point });
    playCrashSound();
  };

  return (
    <>
      {obstacles.map((obs, idx) => {
        const Trap = TRAPS[obs.kind];
        return (
          <Trap
            key={`${levelId}-trap-${idx}`}
            obs={obs}
            tex={tex}
            isHit={hitIndex === idx}
            onHit={(payload) => handleHit(idx, payload)}
          />
        );
      })}
      <CrashFlash />
    </>
  );
}
