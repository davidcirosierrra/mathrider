import { describe, expect, it } from 'vitest';
import { LEVELS } from '../core/levels';
import {
  decodeSharedBridge,
  encodeSharedBridge,
  SHARE_PREFIX,
  type SharedBridge,
} from '../core/sharedBridge';
import { buildBridge } from './buildBridge';
import { simulateRun } from './simulateRun';
import { SOLUTIONS } from './solutions';

function getSolution(levelIndex: number): SharedBridge {
  const level = LEVELS[levelIndex]!;
  const { segments, shot } = SOLUTIONS[level.id]!;
  const { gravity, restitution } = level.defaultPhysics;
  return {
    levelIndex,
    segments: buildBridge(level, segments),
    launch: { speed: shot.speed, angle: shot.angle, gravity, restitution },
  };
}

/** Enlace de una solución con algo cambiado, como si lo tocaran a mano. */
function tamper(levelIndex: number, edit: (shared: SharedBridge) => void) {
  const shared = structuredClone(getSolution(levelIndex));
  edit(shared);
  return decodeSharedBridge(encodeSharedBridge(shared));
}

describe('puentes compartidos', () => {
  it.each(LEVELS.map((level, index) => [level.id, index] as const))(
    'el de %s llega igual y sigue ganando',
    async (id, index) => {
      const link = encodeSharedBridge(getSolution(index));
      expect(link.length).toBeLessThan(120);
      const shared = decodeSharedBridge(link)!;
      expect(shared.levelIndex).toBe(index);
      const run = await simulateRun(LEVELS[index]!, shared.segments, {
        ...shared.launch,
        trapTime: SOLUTIONS[id]!.shot.trapTime,
      });
      expect(run.outcome).toBe('won');
    }
  );

  it('conserva una función escrita a mano', () => {
    const custom = { customExpr: 'sin(π·x) + ½', exprX0: -0.5 };
    const shared = tamper(9, ({ segments }) => {
      Object.assign(segments[0]!, { kind: 'custom', ...custom });
    });
    expect(shared!.segments[0]).toMatchObject({ kind: 'custom', ...custom });
  });

  it('descarta lo que no se puede construir en el juego', () => {
    expect(tamper(0, () => undefined)).not.toBeNull();
    expect(tamper(0, (shared) => (shared.levelIndex = 40))).toBeNull();
    expect(tamper(0, ({ launch }) => (launch.speed = 50))).toBeNull();
    expect(tamper(0, ({ segments }) => segments.pop())).toBeNull();
    expect(tamper(0, ({ segments }) => segments.push(segments[1]!))).toBeNull();
    // En la fase 1 no se puede escribir la función
    expect(
      tamper(0, ({ segments }) => (segments[0]!.kind = 'custom'))
    ).toBeNull();
    expect(tamper(0, ({ segments }) => (segments[1]!.xEnd = 40))).toBeNull();
    expect(tamper(0, ({ segments }) => (segments[0]!.a = 1e6))).toBeNull();
    const link = encodeSharedBridge(getSolution(0));
    expect(decodeSharedBridge(link.slice(0, -6))).toBeNull();
    expect(decodeSharedBridge('')).toBeNull();
    expect(decodeSharedBridge(`${SHARE_PREFIX}%%%`)).toBeNull();
  });

  it('no deja cambiar la gravedad donde el juego no deja', () => {
    const shared = tamper(0, ({ launch }) => (launch.gravity = 3));
    expect(shared!.launch.gravity).toBe(LEVELS[0]!.defaultPhysics.gravity);
  });
});
