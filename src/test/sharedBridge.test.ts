import { describe, expect, it } from 'vitest';
import { LEVELS } from '../core/levels';
import {
  decodeSharedBridge,
  encodeSharedBridge,
  SHARE_PREFIX,
} from '../core/sharedBridge';
import { buildBridge } from './buildBridge';
import { simulateRun } from './simulateRun';
import { SOLUTIONS } from './solutions';

const pack = (data: unknown) =>
  SHARE_PREFIX + Buffer.from(JSON.stringify(data)).toString('base64url');

const unpack = (hash: string) =>
  JSON.parse(
    Buffer.from(hash.slice(SHARE_PREFIX.length), 'base64url').toString()
  ) as [number, string, number[], unknown[][]];

function shareSolution(levelIndex: number) {
  const level = LEVELS[levelIndex]!;
  const { segments, shot } = SOLUTIONS[level.id]!;
  const { gravity, restitution } = level.defaultPhysics;
  return encodeSharedBridge({
    levelIndex,
    segments: buildBridge(level, segments),
    launch: { speed: shot.speed, angle: shot.angle, gravity, restitution },
  });
}

describe('puentes compartidos', () => {
  it.each(LEVELS.map((level, index) => [level.id, index] as const))(
    'el de %s llega igual y sigue ganando',
    async (id, index) => {
      const link = shareSolution(index);
      expect(link.length).toBeLessThan(600);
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
    const data = unpack(shareSolution(9));
    data[3][0] = ['custom', -11.53, -5.4, 0, 0, 0, 1, 'sin(π·x) + ½', 0.5];
    const shared = decodeSharedBridge(pack(data))!;
    expect(shared.segments[0]).toMatchObject({
      kind: 'custom',
      customExpr: 'sin(π·x) + ½',
      exprX0: 0.5,
    });
  });

  it('descarta lo que no se puede construir en el juego', () => {
    const change = (edit: (data: ReturnType<typeof unpack>) => void) => {
      const data = unpack(shareSolution(0));
      edit(data);
      return decodeSharedBridge(pack(data));
    };
    expect(change(() => undefined)).not.toBeNull();
    expect(change((data) => (data[1] = 'no-existe'))).toBeNull();
    expect(change((data) => (data[2][0] = 50))).toBeNull();
    expect(change((data) => data[3].pop())).toBeNull();
    // En la fase 1 no se puede escribir la función
    expect(change((data) => (data[3][0]![0] = 'custom'))).toBeNull();
    expect(change((data) => (data[3][1]![2] = 40))).toBeNull();
    expect(change((data) => (data[3][0]![4] = null))).toBeNull();
    expect(decodeSharedBridge('')).toBeNull();
    expect(decodeSharedBridge(`${SHARE_PREFIX}%%%`)).toBeNull();
  });

  it('no deja cambiar la gravedad donde el juego no deja', () => {
    const data = unpack(shareSolution(0));
    data[2][2] = 3;
    expect(decodeSharedBridge(pack(data))!.launch.gravity).toBe(
      LEVELS[0]!.defaultPhysics.gravity
    );
  });
});
