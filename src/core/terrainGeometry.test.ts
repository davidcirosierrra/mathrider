import { describe, expect, it } from 'vitest';
import { createBridgeMeshData, sampleTerrainCurve } from './terrainGeometry';

describe('terrainGeometry', () => {
  it('samples a curve across the domain and clamps extreme values', () => {
    const samples = sampleTerrainCurve((x) => x * 10, {
      xMin: -5,
      xMax: 5,
      segments: 10,
      yMin: -6,
      yMax: 6,
    });

    expect(samples).toHaveLength(11);
    expect(samples[0]?.x).toBeCloseTo(-5, 5);
    expect(samples[0]?.y).toBe(-6);
    expect(samples[5]?.x).toBeCloseTo(0, 5);
    expect(samples[5]?.y).toBeCloseTo(0, 5);
    expect(samples[10]?.y).toBe(6);
  });

  it('falls back gracefully when the evaluator produces NaN', () => {
    const samples = sampleTerrainCurve((x) => (x === 0 ? Number.NaN : 1.5), {
      xMin: -2,
      xMax: 2,
      segments: 4,
    });

    expect(samples[2]?.valid).toBe(false);
    expect(samples[2]?.y).toBe(1.5);
  });

  it('creates valid watertight bridge mesh buffers and glowing rails', () => {
    const samples = sampleTerrainCurve((x) => Math.sin(x), {
      xMin: -6,
      xMax: 6,
      segments: 32,
    });

    const mesh = createBridgeMeshData(samples, { width: 2.5, thickness: 0.4 });
    const vertexCount = mesh.positions.length / 3;

    expect(vertexCount).toBeGreaterThan(0);
    expect(mesh.normals.length).toBe(mesh.positions.length);
    expect(mesh.uvs.length).toBe(vertexCount * 2);
    expect(mesh.indices.length % 3).toBe(0);
    expect(mesh.leftRail).toHaveLength(samples.length);
    expect(mesh.rightRail).toHaveLength(samples.length);

    for (let i = 0; i < mesh.indices.length; i++) {
      expect(mesh.indices[i]).toBeLessThan(vertexCount);
    }
  });

  it('returns empty buffers for fewer than 2 samples', () => {
    const mesh = createBridgeMeshData([{ x: 0, y: 0, valid: true }]);
    expect(mesh.positions.length).toBe(0);
    expect(mesh.indices.length).toBe(0);
  });
});
