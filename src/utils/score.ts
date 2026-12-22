import type { LevelDef } from '../core/levels';

export function getTotalScore(
  levels: LevelDef[],
  completedLevels: Record<string, boolean>,
  bestRecords: Record<string, number>
): number {
  return levels.reduce((acc, lvl) => {
    if (!completedLevels[lvl.id]) return acc;
    const t = bestRecords[lvl.id];
    const speedBonus =
      t !== undefined ? Math.max(0, Math.round((15 - t) * 50)) : 0;
    return acc + 1000 + speedBonus;
  }, 0);
}
