import { Suspense, useEffect, useRef } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { Physics } from '@react-three/rapier';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { getLevelByIndex } from '../../core/levels';
import { useShortScreen } from '../../hooks/useShortScreen';
import { useGameStore } from '../../store/gameStore';
import { PiecewiseBackdropFormula } from '../hud/PiecewiseBackdropFormula';
import { Collectibles } from './Collectibles';
import { FloatingIslands } from './FloatingIslands';
import { GravityWeight } from './GravityWeight';
import { MobiusCharacter } from './MobiusCharacter';
import { SegmentGestures } from './SegmentGestures';
import { TempleBackdrop } from './TempleBackdrop';
import { TerrainBridge } from './TerrainBridge';

function ResponsiveCameraRig() {
  const { camera, size } = useThree();
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const currentLevelIndex = useGameStore((s) => s.currentLevelIndex);
  const level = getLevelByIndex(currentLevelIndex);

  useEffect(() => {
    const span = level.domain[1] - level.domain[0];
    let targetY: number;
    let targetZ: number;
    let lookY: number;
    let centerX = 0;

    if (size.height <= 500) {
      // Móvil: encuadra el puente, desplazado para que quepa el tirón del orbe a la izquierda
      const visiblePerUnit =
        2 * Math.tan(THREE.MathUtils.degToRad(20)) * (size.width / size.height);
      targetZ = Math.max(13.5, (span + 8) / visiblePerUnit);
      lookY = 1.35;
      centerX = -0.9;
      targetY = lookY + 2.2;
    } else {
      // Scale camera distance proportionally to the level span (11 -> 21.6)
      targetZ = Math.max(17.5, 19.5 * Math.max(0.92, span / 12.6));
      targetY = 3.9;
      lookY = 1.3;
    }

    camera.position.set(centerX, targetY, targetZ);
    controlsRef.current?.target.set(centerX, lookY, 0);
    controlsRef.current?.update();
  }, [camera, size.height, size.width, level.domain]);

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      target={[0, 1.3, 0]}
      enablePan={false}
      minDistance={12}
      maxDistance={42}
      minPolarAngle={Math.PI * 0.25}
      maxPolarAngle={Math.PI * 0.56}
      minAzimuthAngle={-Math.PI * 0.28}
      maxAzimuthAngle={Math.PI * 0.28}
    />
  );
}

export function GameScene() {
  const gravity = useGameStore((s) => s.gravity);
  const isShort = useShortScreen();

  return (
    <div className="absolute inset-0 isolate h-full w-full">
      <TempleBackdrop />
      {isShort && <PiecewiseBackdropFormula isShort />}
      <Canvas
        shadows
        dpr={[1, 2]}
        gl={{ alpha: true }}
        camera={{ position: [0, 3.8, 19.5], fov: 40, near: 0.1, far: 160 }}
      >
        {/* Warm torchlit adventure lighting for platforms, start/goal, and Möbius */}
        <hemisphereLight args={['#fde68a', '#3b2412', 1.15]} />
        <directionalLight
          position={[12, 18, 14]}
          intensity={1.85}
          color="#ffedd5"
          castShadow
          shadow-mapSize-width={2048}
          shadow-mapSize-height={2048}
          shadow-camera-left={-15}
          shadow-camera-right={15}
          shadow-camera-top={12}
          shadow-camera-bottom={-12}
          shadow-bias={-0.0005}
        />

        <Suspense fallback={null}>
          <Physics gravity={[0, -gravity, 0]}>
            <FloatingIslands />
            <GravityWeight />
            <TerrainBridge />
            <Collectibles />
            <MobiusCharacter />
          </Physics>
        </Suspense>

        <ResponsiveCameraRig />
        <SegmentGestures />
      </Canvas>
    </div>
  );
}
