import { CuboidCollider, RigidBody } from '@react-three/rapier';
import { getGoalX, getLaunchX } from '../../core/launchPad';
import { WORLDS } from '../../core/levels';
import {
  getGoalFriction,
  GOAL_LEDGE_BOXES,
  START_LEDGE,
} from '../../core/world';
import { useCurrentLevel, useGameStore } from '../../store/gameStore';
import { GoalVisual } from './GoalVisual';
import { LaunchPlate } from './LaunchPlate';
import { Traps } from './Traps';

export function FloatingIslands() {
  const friction = useGameStore((s) => s.friction);
  const level = useCurrentLevel();
  const theme = WORLDS[level.worldId];

  const startX = getLaunchX(level);
  const goalX = getGoalX(level);

  return (
    <group>
      {/* Salida: caja invisible con el plato de luz */}
      <RigidBody
        key={`${level.id}-start-${level.startY}-${startX}`}
        type="fixed"
        position={[startX, level.startY, 0]}
        colliders={false}
        friction={START_LEDGE.friction}
        restitution={START_LEDGE.restitution}
      >
        {START_LEDGE.boxes.map(({ half, at }, i) => (
          <CuboidCollider key={i} args={half} position={at} />
        ))}
        <LaunchPlate glowColor={theme.accentColor} />
      </RigidBody>

      {/* COMPACT BROKEN GOAL LEDGE (Right) with level-specific math emblem */}
      <RigidBody
        key={`${level.id}-goal-${level.goalY}-${goalX}`}
        type="fixed"
        position={[goalX, level.goalY, 0]}
        colliders={false}
        friction={getGoalFriction(friction)}
      >
        {GOAL_LEDGE_BOXES.map(({ half, at }, i) => (
          <CuboidCollider key={i} args={half} position={at} />
        ))}
        <GoalVisual symbol={level.goalSymbol} glowColor={theme.accentColor} />
      </RigidBody>

      <Traps levelId={level.id} obstacles={level.obstacles ?? []} />
    </group>
  );
}
