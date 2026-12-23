import RAPIER from '@dimforge/rapier3d-compat';
import { createSegmentMesh } from '../core/bridge';
import {
  getGoalX,
  getLaunchX,
  getLaunchY,
  MOBIUS_RADIUS,
} from '../core/launchPad';
import type { LevelDef, ObstacleDef, PhysicsDefaults } from '../core/levels';
import { launchVelocity } from '../core/physicsControls';
import { evaluateSegments, type SegmentDef } from '../core/piecewise';
import { applyZones } from '../core/zones';
import { advanceRun, PHYSICS_STEP, type RunOutcome } from '../core/run';
import {
  BALL,
  BLADE_BOX,
  COLUMN_BOX,
  getGoalFriction,
  getTrapY,
  GOAL_LEDGE_BOXES,
  isMovingTrap,
  RELIC_RADIUS,
  SAW_RADIUS,
  START_LEDGE,
  WALL_BOX,
  type BoxSpec,
} from '../core/world';

const MAX_SECONDS = 60;

export interface Shot {
  speed: number;
  angle: number;
  /** Segundos que llevan las trampas en marcha al lanzar. */
  trapTime?: number;
  physics?: Partial<PhysicsDefaults>;
}

export interface RunResult {
  outcome: RunOutcome;
  time: number;
  relics: boolean[];
  /** Hasta dónde llegó. */
  x: number;
}

const boxShape = ({ half, at }: BoxSpec) =>
  RAPIER.ColliderDesc.cuboid(...half).setTranslation(...at);

/** Un tiro completo con la misma física y las mismas reglas que el juego. */
export async function simulateRun(
  level: LevelDef,
  segments: SegmentDef[],
  { speed, angle, trapTime = 0, physics }: Shot
): Promise<RunResult> {
  await RAPIER.init();
  const { gravity, friction, restitution } = {
    ...level.defaultPhysics,
    ...physics,
  };
  const world = new RAPIER.World({ x: 0, y: -gravity, z: 0 });
  world.timestep = PHYSICS_STEP;
  const bridge = evaluateSegments(segments);

  const addFixed = (
    x: number,
    y: number,
    shapes: RAPIER.ColliderDesc[],
    surface?: { friction: number; restitution: number }
  ) => {
    const desc = RAPIER.RigidBodyDesc.fixed().setTranslation(x, y, 0);
    const body = world.createRigidBody(desc);
    return shapes.map((shape) => {
      if (surface) {
        shape.setFriction(surface.friction).setRestitution(surface.restitution);
      }
      return world.createCollider(shape, body);
    });
  };

  addFixed(
    getLaunchX(level),
    level.startY,
    START_LEDGE.boxes.map(boxShape),
    START_LEDGE
  );
  addFixed(getGoalX(level), level.goalY, GOAL_LEDGE_BOXES.map(boxShape), {
    friction: getGoalFriction(friction),
    restitution: 0,
  });
  for (const item of bridge) {
    if (item.segment.kind === 'gap') continue;
    const { positions, indices } = createSegmentMesh(item, level);
    const shape = RAPIER.ColliderDesc.trimesh(positions, indices);
    addFixed(0, 0, [shape], { friction, restitution });
  }

  const trapShape = ({ kind }: ObstacleDef) => {
    if (kind === 'sawblade') return RAPIER.ColliderDesc.ball(SAW_RADIUS);
    if (kind === 'broken-wall') return boxShape(WALL_BOX);
    return boxShape(kind === 'column' ? COLUMN_BOX : BLADE_BOX);
  };
  const moving: { body: RAPIER.RigidBody; obstacle: ObstacleDef }[] = [];
  const traps = (level.obstacles ?? []).map((obstacle) => {
    const { x, y } = obstacle;
    const isMoving = isMovingTrap(obstacle);
    const desc = isMoving
      ? RAPIER.RigidBodyDesc.kinematicPositionBased()
      : RAPIER.RigidBodyDesc.fixed();
    const startY = isMoving ? getTrapY(obstacle, trapTime, bridge) : y;
    const body = world.createRigidBody(desc.setTranslation(x, startY, 0));
    if (isMoving) moving.push({ body, obstacle });
    return world.createCollider(trapShape(obstacle), body);
  });

  const [vx, vy] = launchVelocity(speed, angle);
  const ball = world.createRigidBody(
    RAPIER.RigidBodyDesc.dynamic()
      .setTranslation(getLaunchX(level), getLaunchY(level), 0)
      .setLinvel(vx, vy, 0)
      .setAngvel({ x: 0, y: 0, z: -vx / MOBIUS_RADIUS })
      .enabledTranslations(true, true, false)
      .enabledRotations(false, false, true)
      .setLinearDamping(BALL.linearDamping)
      .setAngularDamping(BALL.angularDamping)
      .setCcdEnabled(true)
  );
  const ballCollider = world.createCollider(
    RAPIER.ColliderDesc.ball(MOBIUS_RADIUS)
      .setFriction(friction)
      .setRestitution(restitution)
      .setDensity(BALL.density),
    ball
  );

  const clock = { time: 0, stuck: 0 };
  const relics = level.collectibles.map(() => false);
  let outcome: RunOutcome = 'running';
  while (outcome === 'running' && clock.time < MAX_SECONDS) {
    for (const { body, obstacle } of moving) {
      const time = trapTime + clock.time + PHYSICS_STEP;
      body.setNextKinematicTranslation({
        x: obstacle.x,
        y: getTrapY(obstacle, time, bridge),
        z: 0,
      });
    }
    const at = ball.translation();
    const { x: ballVx, y: ballVy } = ball.linvel();
    const pushed = applyZones(level.zones, bridge, {
      x: at.x,
      y: at.y,
      vx: ballVx,
      vy: ballVy,
    });
    if (pushed) ball.setLinvel({ x: pushed.vx, y: pushed.vy, z: 0 }, true);
    world.step();

    const { x, y } = ball.translation();
    const velocity = ball.linvel();
    outcome = advanceRun(clock, level, {
      x,
      y,
      speed: Math.hypot(velocity.x, velocity.y),
    });
    level.collectibles.forEach(([rx, ry], i) => {
      if (Math.hypot(rx - x, ry - y) < MOBIUS_RADIUS + RELIC_RADIUS) {
        relics[i] = true;
      }
    });
    if (outcome !== 'running') break;
    for (const trap of traps) {
      world.contactPair(ballCollider, trap, () => (outcome = 'failed'));
    }
  }
  const { x } = ball.translation();
  world.free();
  return { outcome, time: clock.time, relics, x };
}
