import {
  Suspense,
  useEffect,
  useRef,
  useState,
  type ComponentRef,
} from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { Physics } from '@react-three/rapier';
import * as THREE from 'three';
import { getLaunchX, getLaunchY } from '../../core/launchPad';
import { PHYSICS_STEP } from '../../core/run';
import { SHORT_SCREEN_PX, useShortScreen } from '../../hooks/useShortScreen';
import { useContextLost } from '../../hooks/useContextLost';
import { useCameraView } from '../../store/cameraView';
import {
  isGameCovered,
  useCurrentLevel,
  useGameStore,
} from '../../store/gameStore';
import { PiecewiseBackdropFormula } from '../hud/PiecewiseBackdropFormula';
import { ErrorScreen } from '../screens/ErrorScreen';
import { Collectibles } from './Collectibles';
import { FloatingIslands } from './FloatingIslands';
import { BounceRing } from './BounceRing';
import { GravityWeight } from './GravityWeight';
import { MobiusCharacter } from './MobiusCharacter';
import { SceneLights } from './SceneLights';
import { SegmentGestures } from './SegmentGestures';
import { TempleBackdrop } from './TempleBackdrop';
import { TerrainBridge } from './TerrainBridge';

const FOV = 40;
const HALF_FOV = THREE.MathUtils.degToRad(FOV / 2);
const MIN_POLAR = Math.PI * 0.25;
const MAX_POLAR = Math.PI * 0.56;
const MAX_AZIMUTH = Math.PI * 0.28;

/** Alto en px que ocupan en móvil cuatro ecuaciones y la barra de arriba. */
const FORMULAS_PX = 108;
const TOP_BAR_PX = 46;
/** Lo que baja el puente de la peana más baja y sube la meta sobre la suya. */
const BRIDGE_DIP = 1.5;
const GOAL_RISE = 1.5;

function ResponsiveCameraRig() {
  const { camera, size, gl } = useThree();
  const controlsRef = useRef<ComponentRef<typeof OrbitControls> | null>(null);
  const level = useCurrentLevel();

  useEffect(() => {
    const span = level.domain[1] - level.domain[0];
    let targetY: number;
    let targetZ: number;
    let lookY: number;
    let centerX = 0;
    // Las fases de altura suben el encuadre y, si no caben, lo alejan
    const lift = Math.max(0, (level.goalY - 2.4) / 2);
    const tallZ = (level.goalY + 9) / (2 * Math.tan(HALF_FOV));

    if (size.height <= SHORT_SCREEN_PX) {
      // Móvil: encuadra el puente, desplazado para que quepa el tirón del orbe a la izquierda
      const visiblePerUnit =
        2 * Math.tan(HALF_FOV) * (size.width / size.height);
      targetZ = Math.max(12.2, (span + 8) / visiblePerUnit, tallZ);
      lookY = 1.6 + lift;
      if (level.segmentCount > 3) {
        // Que las cuatro ecuaciones no tapen el puente ni la meta toque la barra
        const pxPerUnit = size.height / (2 * Math.tan(HALF_FOV) * targetZ);
        const half = size.height / 2;
        const lowest = Math.min(level.startY, level.goalY) - BRIDGE_DIP;
        const highest = Math.max(level.startY, level.goalY) + GOAL_RISE;
        lookY = Math.max(
          Math.min(lookY, lowest + (half - FORMULAS_PX) / pxPerUnit),
          highest - (half - TOP_BAR_PX) / pxPerUnit
        );
      }
      centerX = -0.9;
      targetY = lookY + 2.2;
    } else {
      // Scale camera distance proportionally to the level span (11 -> 21.6)
      targetZ = Math.max(17.5, 19.5 * Math.max(0.92, span / 12.6));
      // Aquí el panel de abajo tapa media escena: se sube menos
      targetY = 3.9 + lift * 0.3;
      lookY = 1.3 + lift * 0.3;
    }

    camera.position.set(centerX, targetY, targetZ);
    controlsRef.current?.target.set(centerX, lookY, 0);
    controlsRef.current?.update();

    const home = new THREE.Spherical().setFromVector3(
      new THREE.Vector3(0, targetY - lookY, targetZ)
    );
    const target = new THREE.Vector3(centerX, lookY, 0);
    const readSpherical = () =>
      new THREE.Spherical().setFromVector3(camera.position.clone().sub(target));
    const place = (spherical: THREE.Spherical) => {
      camera.position.setFromSpherical(spherical).add(target);
      controlsRef.current?.update();
    };
    // De lado, el extremo cercano crece: se aleja lo justo para que no se salga
    const halfWidth = Math.tan(HALF_FOV) * (size.width / size.height);
    const fitFactor = (theta: number) =>
      Math.cos(theta) + halfWidth * Math.sin(Math.abs(theta));
    const syncView = () => {
      const { theta, phi } = readSpherical();
      useCameraView.setState({
        azimuth: theta - home.theta,
        polar: phi - home.phi,
      });
    };

    // Dónde cae Möbius en pantalla, para que los e2e puedan tirar de él
    camera.updateMatrixWorld();
    const orb = new THREE.Vector3(getLaunchX(level), getLaunchY(level), 0);
    orb.project(camera);
    gl.domElement.setAttribute(
      'data-orb',
      JSON.stringify({
        x: ((orb.x + 1) / 2) * size.width,
        y: ((1 - orb.y) / 2) * size.height,
      })
    );

    const controls = controlsRef.current;
    controls?.addEventListener('change', syncView);
    useCameraView.setState({
      azimuth: 0,
      polar: 0,
      rig: {
        rotate: (deltaAzimuth, deltaPolar) => {
          const next = readSpherical();
          const baseRadius = next.radius / fitFactor(next.theta);
          next.theta = THREE.MathUtils.clamp(
            next.theta + deltaAzimuth,
            -MAX_AZIMUTH,
            MAX_AZIMUTH
          );
          next.phi = THREE.MathUtils.clamp(
            next.phi + deltaPolar,
            MIN_POLAR,
            MAX_POLAR
          );
          next.radius = baseRadius * fitFactor(next.theta);
          place(next);
        },
        center: () => place(home),
      },
    });

    return () => {
      controls?.removeEventListener('change', syncView);
      useCameraView.setState({ rig: null });
    };
  }, [camera, gl, size.height, size.width, level]);

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      target={[0, 1.3, 0]}
      enablePan={false}
      minDistance={12}
      maxDistance={42}
      minPolarAngle={MIN_POLAR}
      maxPolarAngle={MAX_POLAR}
      minAzimuthAngle={-MAX_AZIMUTH}
      maxAzimuthAngle={MAX_AZIMUTH}
      // El dedo y el botón izquierdo solo editan (SegmentGestures)
      mouseButtons={{ RIGHT: THREE.MOUSE.ROTATE }}
      touches={{}}
    />
  );
}

export function GameScene() {
  const [canvas, setCanvas] = useState<HTMLCanvasElement | null>(null);
  const isContextLost = useContextLost(canvas);
  const gravity = useGameStore((s) => s.gravity);
  const isCovered = useGameStore(isGameCovered);
  const isShort = useShortScreen();

  return (
    <div className="absolute inset-0 isolate h-full w-full">
      <TempleBackdrop />
      <Canvas
        shadows
        // Tapada no hace falta gastar batería
        frameloop={isCovered ? 'demand' : 'always'}
        dpr={[1, 2]}
        gl={{ alpha: true }}
        onCreated={({ gl }) => setCanvas(gl.domElement)}
        camera={{ position: [0, 3.8, 19.5], fov: FOV, near: 0.1, far: 160 }}
      >
        <SceneLights />

        <Suspense fallback={null}>
          {/* Con el orbe rodando, `demand` no basta: Rapier sigue pidiendo pasos */}
          <Physics
            gravity={[0, -gravity, 0]}
            timeStep={PHYSICS_STEP}
            paused={isCovered}
          >
            <FloatingIslands />
            <GravityWeight />
            <BounceRing />
            <TerrainBridge />
            <Collectibles />
            <MobiusCharacter />
          </Physics>
        </Suspense>

        <ResponsiveCameraRig />
        <SegmentGestures />
      </Canvas>
      {isShort && <PiecewiseBackdropFormula isShort />}
      {isContextLost && <ErrorScreen reason="contextLost" />}
    </div>
  );
}
