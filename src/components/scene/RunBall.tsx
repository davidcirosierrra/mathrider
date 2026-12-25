import { useRef, type RefObject } from 'react';
import {
  BallCollider,
  RigidBody,
  useAfterPhysicsStep,
  useBeforePhysicsStep,
  type RapierRigidBody,
} from '@react-three/rapier';
import { getLaunchX, getLaunchY, MOBIUS_RADIUS } from '../../core/launchPad';
import { launchVelocity } from '../../core/physicsControls';
import { evaluateSegments, findSegmentAt } from '../../core/piecewise';
import { advanceRun, createRunClock } from '../../core/run';
import { BALL } from '../../core/world';
import { applyZones } from '../../core/zones';
import { useCurrentLevel, useGameStore } from '../../store/gameStore';
import { playFailSound, playVictorySound } from '../../utils/sound';

/**
 * Bola física de un tiro. Todo va por pasos de física y no por fotogramas:
 * el mismo tiro da el mismo resultado y el mismo tiempo en cualquier móvil.
 */
export function RunBall({
  bodyRef,
}: {
  bodyRef: RefObject<RapierRigidBody | null>;
}) {
  const level = useCurrentLevel();
  const friction = useGameStore((s) => s.friction);
  const restitution = useGameStore((s) => s.restitution);
  const isLaunched = useRef(false);
  const clock = useRef(createRunClock());

  useBeforePhysicsStep(() => {
    const body = bodyRef.current;
    if (!body) return;
    if (isLaunched.current) {
      const at = body.translation();
      const { x: vx, y: vy } = body.linvel();
      const bridge = evaluateSegments(useGameStore.getState().segments);
      const pushed = applyZones(level.zones, bridge, {
        x: at.x,
        y: at.y,
        vx,
        vy,
      });
      if (pushed) body.setLinvel({ x: pushed.vx, y: pushed.vy, z: 0 }, true);
      return;
    }
    const { initialSpeed, launchAngle } = useGameStore.getState();
    const [x, y] = launchVelocity(initialSpeed, launchAngle);
    body.setTranslation(
      { x: getLaunchX(level), y: getLaunchY(level), z: 0 },
      true
    );
    body.setLinvel({ x, y, z: 0 }, true);
    body.setAngvel({ x: 0, y: 0, z: -x / MOBIUS_RADIUS }, true);
    isLaunched.current = true;
  });

  useAfterPhysicsStep(() => {
    const body = bodyRef.current;
    const game = useGameStore.getState();
    // En un mismo fotograma puede haber pasos después de acabar
    if (!body || !isLaunched.current || game.status !== 'running') return;

    const { x, y } = body.translation();
    const velocity = body.linvel();
    const speed = Math.hypot(velocity.x, velocity.y);
    const outcome = advanceRun(clock.current, level, { x, y, speed });
    const { time } = clock.current;

    if (outcome === 'won') {
      game.completeLevel(time);
      playVictorySound();
      return;
    }
    // Lo que se ve cambia cada décima; más a menudo solo repinta
    if (outcome === 'failed' || time - game.elapsedTime >= 0.1) {
      game.setElapsedTime(time);
    }
    if (outcome === 'failed') {
      game.failRun();
      playFailSound();
      return;
    }
    const index = findSegmentAt(game.segments, x);
    game.setActiveRunSegmentIndex(index < 0 ? null : index);
  });

  return (
    <RigidBody
      ref={bodyRef}
      position={[getLaunchX(level), getLaunchY(level), 0]}
      colliders={false}
      enabledTranslations={[true, true, false]}
      enabledRotations={[false, false, true]}
      linearDamping={BALL.linearDamping}
      angularDamping={BALL.angularDamping}
      ccd
    >
      <BallCollider
        args={[MOBIUS_RADIUS]}
        friction={friction}
        restitution={restitution}
        density={BALL.density}
      />
    </RigidBody>
  );
}
