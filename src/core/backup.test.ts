import { describe, expect, it } from 'vitest';
import { createBackup, mergeProgress, readBackup } from './backup';

const record = (time: number, stars: number, score: number) => ({
  time,
  stars,
  score,
  bridge: [],
  launch: undefined,
});

describe('copia del progreso', () => {
  it('se recupera igual', () => {
    const progress = { 'sine-1': record(5, 3, 2200) };
    expect(readBackup(createBackup(progress))).toEqual(progress);
  });

  it('rechaza lo que no es una copia del juego', () => {
    expect(readBackup('hola')).toBeNull();
    expect(readBackup('null')).toBeNull();
    expect(readBackup('{"app":"otro","progress":{}}')).toBeNull();
    expect(readBackup(createBackup({}))).toBeNull();
    expect(readBackup(createBackup({ rara: record(5, 3, 1) }))).toBeNull();
  });

  it('al juntar no se pierde nada de lo que ya había', () => {
    const merged = mergeProgress(
      { 'sine-1': record(5, 2, 2000), 'sine-2': record(7, 1, 1300) },
      { 'sine-1': record(8, 3, 2100) }
    );
    expect(merged['sine-1']).toMatchObject({ time: 5, stars: 3, score: 2100 });
    expect(merged['sine-2']).toMatchObject({ time: 7, stars: 1 });
  });
});
