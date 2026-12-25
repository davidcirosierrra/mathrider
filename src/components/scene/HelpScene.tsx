import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  type RefObject,
} from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { createSegmentMesh } from '../../core/bridge';
import {
  HELP_LEVEL,
  HELP_SEGMENT_LEVEL,
  type HelpFrame,
  type HelpPage,
} from '../../core/help';
import { getGoalX, getLaunchX } from '../../core/launchPad';
import { WORLDS } from '../../core/levels';
import { evaluateSegments, type SegmentDef } from '../../core/piecewise';
import { drawPointers, prepareCanvas, type HelpInput } from './helpPointers';
import { RingVisual } from './BounceRing';
import { GoalVisual } from './GoalVisual';
import { WeightVisual } from './GravityWeight';
import { LaunchArrows } from './LaunchArrows';
import { LaunchPlate } from './LaunchPlate';
import { MobiusVisual } from './MobiusVisual';
import { SceneLights } from './SceneLights';
import { SegmentVisual } from './TerrainBridge';
import { createStoneBridgeTexture } from './textures';

const FOV = 40;
const HALF_TAN = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
/** Lo que sube la cámara por cada unidad que se aleja, como en la partida. */
const CAMERA_RISE = 0.18;
const MAX_PX_PER_UNIT = 84;
const { accentColor, bridgeGlow } = WORLDS[HELP_LEVEL.worldId];

/** Mundo que tiene que caber en cada pantalla. */
const BOUNDS: Record<
  HelpPage['id'],
  { halfWidth: number; bottom: number; top: number }
> = {
  launch: { halfWidth: 7.6, bottom: 0, top: 4.9 },
  segment: { halfWidth: 5.8, bottom: -0.9, top: 4.6 },
};

interface Insets {
  top: number;
  bottom: number;
}

/** Encuadra la demostración en el hueco que dejan la cabecera y los textos. */
function HelpCamera({
  page,
  insets,
}: {
  page: HelpPage['id'];
  insets: Insets;
}) {
  const camera = useThree((s) => s.camera);
  const { width, height } = useThree((s) => s.size);

  useLayoutEffect(() => {
    const { halfWidth, bottom, top } = BOUNDS[page];
    const free = height - insets.top - insets.bottom;
    const scale = Math.min(
      width / (2 * halfWidth),
      free / (top - bottom),
      MAX_PX_PER_UNIT
    );
    const distance = height / (2 * HALF_TAN * scale);
    const below = insets.top + free / 2 - height / 2;
    const lookY = (top + bottom) / 2 + below / scale;
    camera.position.set(0, lookY + distance * CAMERA_RISE, distance);
    camera.lookAt(0, lookY, 0);
    camera.updateMatrixWorld();
  }, [camera, height, insets, page, width]);

  return null;
}

/** Los dedos, en un lienzo encima, con la proyección de la cámara. */
function Pointers({
  canvas,
  frame,
  input,
}: {
  canvas: RefObject<HTMLCanvasElement | null>;
  frame: HelpFrame;
  input: HelpInput;
}) {
  const camera = useThree((s) => s.camera);
  const { width, height } = useThree((s) => s.size);

  useEffect(() => {
    const ctx = canvas.current && prepareCanvas(canvas.current, width, height);
    if (!ctx) return;
    const toScreen = (x: number, y: number): [number, number] => {
      const p = new THREE.Vector3(x, y, 0).project(camera);
      return [((p.x + 1) / 2) * width, ((1 - p.y) / 2) * height];
    };
    drawPointers(ctx, toScreen, frame.pointers, input);
  }, [camera, canvas, frame, height, input, width]);

  return null;
}

function Bridge({
  segment,
  page,
}: {
  segment: SegmentDef;
  page: HelpPage['id'];
}) {
  const stoneTexture = useMemo(() => createStoneBridgeTexture(), []);
  useEffect(() => () => stoneTexture.dispose(), [stoneTexture]);
  const isSegment = page === 'segment';
  const mesh = useMemo(
    () =>
      createSegmentMesh(
        evaluateSegments([segment])[0]!,
        isSegment ? HELP_SEGMENT_LEVEL : HELP_LEVEL
      ),
    [isSegment, segment]
  );
  return (
    <SegmentVisual
      mesh={mesh}
      isSelected={isSegment}
      stoneTexture={stoneTexture}
      glow={bridgeGlow}
    />
  );
}

function Launch({ frame }: { frame: HelpFrame }) {
  const { mobius, launch, gravity, restitution, isRingOpen, goalFlash } = frame;
  const ringRef = useRef<THREE.Group>(null);
  useLayoutEffect(() => {
    if (ringRef.current) ringRef.current.rotation.z = mobius.angle;
  }, [mobius.angle]);

  return (
    <>
      <group position={[getLaunchX(HELP_LEVEL), HELP_LEVEL.startY, 0]}>
        <LaunchPlate glowColor={accentColor} />
      </group>
      <group
        position={[getGoalX(HELP_LEVEL), HELP_LEVEL.goalY, 0]}
        scale={1 + 0.12 * goalFlash}
      >
        <GoalVisual symbol={HELP_LEVEL.goalSymbol} glowColor={accentColor} />
      </group>
      <WeightVisual level={HELP_LEVEL} gravity={gravity} />
      {isRingOpen && (
        <RingVisual level={HELP_LEVEL} restitution={restitution} />
      )}
      {/* Aparece y desaparece encogiendo: a escala 0 no hay normales */}
      <MobiusVisual
        ringRef={ringRef}
        position={[mobius.x, mobius.y, 0]}
        scale={Math.max(0.001, mobius.opacity)}
      />
      {launch && (
        <LaunchArrows
          origin={[mobius.x, mobius.y]}
          speed={launch.speed}
          angle={launch.angle}
        />
      )}
    </>
  );
}

/** La demostración de la ayuda, con las mismas piezas que la partida. */
export function HelpScene({
  page,
  frame,
  input,
  insets,
}: {
  page: HelpPage['id'];
  frame: HelpFrame;
  input: HelpInput;
  insets: Insets;
}) {
  const pointersRef = useRef<HTMLCanvasElement>(null);
  return (
    <>
      <Canvas
        shadows
        dpr={[1, 2]}
        gl={{ alpha: true }}
        camera={{ fov: FOV, near: 0.1, far: 160 }}
      >
        <SceneLights />
        <HelpCamera page={page} insets={insets} />
        <Bridge page={page} segment={frame.segment} />
        {page === 'launch' && <Launch frame={frame} />}
        <Pointers canvas={pointersRef} frame={frame} input={input} />
      </Canvas>
      <canvas ref={pointersRef} className="absolute inset-0 h-full w-full" />
    </>
  );
}
