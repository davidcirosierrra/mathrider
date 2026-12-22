import { Suspense, useEffect, useRef } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { Physics } from '@react-three/rapier';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { getLevelByIndex } from '../../core/levels';
import { useGameStore } from '../../store/gameStore';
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
    const isShortLandscape = size.height < 520;
    const span = level.domain[1] - level.domain[0];
    // Scale camera distance proportionally to the level span (11 -> 21.6)
    const spanRatio = span / 12.6;
    const baseZ = isShortLandscape ? 21.5 : 19.5;
    const targetZ = Math.max(17.5, baseZ * Math.max(0.92, spanRatio));
    const targetY = isShortLandscape ? 3.2 : 3.9;
    const lookY = isShortLandscape ? 0.1 : 1.3;

    camera.position.set(0, targetY, targetZ);
    controlsRef.current?.target.set(0, lookY, 0);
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

  return (
    <div className="absolute inset-0 isolate h-full w-full">
      <TempleBackdrop />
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
