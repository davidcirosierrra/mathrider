import { getSolidStart } from './launchPad';
import type { LevelDef } from './levels';
import type { EvaluatedSegment } from './piecewise';
import {
  createBridgeMeshData,
  sampleTerrainCurve,
  type BridgeMeshData,
} from './terrainGeometry';

const SAMPLES_PER_UNIT = 9;
const MIN_SAMPLES = 18;

/** Malla de un tramo, la misma para lo que se ve y para lo que choca. */
export function createSegmentMesh(
  item: EvaluatedSegment,
  level: LevelDef
): BridgeMeshData {
  const xMin = getSolidStart(item, level);
  const xMax = item.segment.xEnd;
  const samples = sampleTerrainCurve((x) => item.evaluate(x) ?? item.anchorY, {
    xMin,
    xMax,
    segments: Math.max(
      MIN_SAMPLES,
      Math.round((xMax - xMin) * SAMPLES_PER_UNIT)
    ),
  });
  return createBridgeMeshData(samples);
}
