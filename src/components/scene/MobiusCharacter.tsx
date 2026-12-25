import { useText } from '../../i18n';
import { useRef } from 'react';
import { Html } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import type { RapierRigidBody } from '@react-three/rapier';
import * as THREE from 'three';
import { getLaunchX, getLaunchY, MOBIUS_RADIUS } from '../../core/launchPad';
import {
  bounceAt,
  pullToLaunch,
  restitutionToBounce,
} from '../../core/physicsControls';
import { useCurrentLevel, useGameStore } from '../../store/gameStore';
import { playLaunchSound } from '../../utils/sound';
import { IconButton } from '../ui/Button';
import { RetryIcon } from '../ui/icons';
import { LaunchArrows } from './LaunchArrows';
import { MobiusVisual } from './MobiusVisual';
import { RunBall } from './RunBall';

/** Möbius en la partida: su movimiento, la puntería y, durante el tiro, la bola física. */
export function MobiusCharacter() {
  const status = useGameStore((s) => s.status);
  const runId = useGameStore((s) => s.runId);
  const level = useCurrentLevel();
  const launchX = getLaunchX(level);
  const launchY = getLaunchY(level);

  const bodyRef = useRef<RapierRigidBody | null>(null);
  const visualRef = useRef<THREE.Group | null>(null);
  const ringRef = useRef<THREE.Group | null>(null);

  useFrame(({ clock }, delta) => {
    const t = clock.elapsedTime;
    const visual = visualRef.current;
    const ring = ringRef.current;
    if (!visual || !ring) return;

    if (status === 'idle') {
      const { slingshotPull, physicsOpen, gravity, restitution } =
        useGameStore.getState();
      let height = Math.sin(t * 2.6) * 0.03;
      let lean = Math.sin(t * 1.5) * 0.035;
      // Quieto al apuntar: las flechas salen de su centro
      if (slingshotPull) height = lean = 0;
      else if (physicsOpen) {
        height = bounceAt(t, restitutionToBounce(restitution), gravity);
        lean = 0;
      }
      visual.position.set(launchX, launchY + height, 0);
      visual.rotation.set(0, 0, lean);
      ring.rotation.z = t * 0.35;
      return;
    }

    // Al acabar el tiro se queda donde estaba
    const body = bodyRef.current;
    if (status !== 'running' || !body) return;
    const { x, y } = body.translation();
    const velocityX = body.linvel().x;
    visual.position.set(x, y, 0);
    visual.rotation.z = THREE.MathUtils.lerp(
      visual.rotation.z,
      THREE.MathUtils.clamp(-velocityX * 0.022, -0.2, 0.2),
      0.12
    );
    ring.rotation.z -= (velocityX * Math.min(delta, 0.05)) / MOBIUS_RADIUS;
  });

  return (
    <>
      {status === 'running' && <RunBall key={runId} bodyRef={bodyRef} />}
      {status === 'idle' && <Aim />}

      <MobiusVisual
        visualRef={visualRef}
        ringRef={ringRef}
        position={[launchX, launchY, 0]}
      />
    </>
  );
}

/** Flechas del tiro y botón para repetir el último. */
function Aim() {
  const text = useText();
  const level = useCurrentLevel();
  const attempts = useGameStore((s) => s.attempts);
  // Un puente compartido trae su tiro
  const hasSharedShot = useGameStore((s) => s.sharedSegments !== null);
  const pull = useGameStore((s) => s.slingshotPull);
  const physicsOpen = useGameStore((s) => s.physicsOpen);
  const equationError = useGameStore((s) => s.equationError);
  const isMenuOpen = useGameStore((s) => s.isMenuOpen);
  const lastSpeed = useGameStore((s) => s.initialSpeed);
  const lastAngle = useGameStore((s) => s.launchAngle);
  const startRun = useGameStore((s) => s.startRun);

  const launchX = getLaunchX(level);
  const launchY = getLaunchY(level);
  const launch = pull && pullToLaunch(pull.dx, pull.dy);
  const canRetry =
    (attempts > 0 || hasSharedShot) && !pull && !physicsOpen && !equationError;

  return (
    <>
      {/* Último tiro, tenue para comparar, y tiro que se está apuntando */}
      {attempts > 0 && pull && (
        <LaunchArrows
          origin={[launchX, launchY]}
          speed={lastSpeed}
          angle={lastAngle}
          isGhost
        />
      )}
      {launch && (
        <LaunchArrows
          origin={[launchX, launchY]}
          speed={launch.speed}
          angle={launch.angle}
        />
      )}
      {canRetry && !isMenuOpen && (
        <Html position={[launchX, launchY + 1.55, 0]} center>
          <div onPointerDown={(e) => e.stopPropagation()}>
            <IconButton
              label={text.hud.repeatShot}
              isFloating
              playSound={playLaunchSound}
              onClick={startRun}
            >
              <RetryIcon />
            </IconButton>
          </div>
        </Html>
      )}
    </>
  );
}
