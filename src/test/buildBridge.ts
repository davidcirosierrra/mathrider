import { getBridgeDomain } from '../core/launchPad';
import type { LevelDef } from '../core/levels';
import { createSegmentsForLevel, type SegmentDef } from '../core/piecewise';

/** Puente de una fase con sus tramos a medida. */
export function buildBridge(
  level: LevelDef,
  segments: Partial<SegmentDef>[]
): SegmentDef[] {
  const [xStart] = getBridgeDomain(level);
  return createSegmentsForLevel(
    level.domain,
    level.segmentCount,
    level.startY,
    segments
  ).map((seg, i) => (i === 0 ? { ...seg, xStart } : seg));
}
