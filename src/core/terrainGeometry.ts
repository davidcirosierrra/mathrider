import { clamp } from './math';

/** Alturas entre las que se construye el puente. */
export const TERRAIN_Y_MIN = -6.5;
export const TERRAIN_Y_MAX = 7.5;
export const BRIDGE_WIDTH = 2.5;
const BRIDGE_THICKNESS = 0.22;

export interface TerrainSample {
  x: number;
  y: number;
  valid: boolean;
}

export interface SampleOptions {
  xMin: number;
  xMax: number;
  segments?: number;
  yMin?: number;
  yMax?: number;
}

export interface BridgeMeshOptions {
  width?: number;
  thickness?: number;
}

export interface BridgeMeshData {
  positions: Float32Array;
  normals: Float32Array;
  uvs: Float32Array;
  indices: Uint32Array;
  leftRail: [number, number, number][];
  rightRail: [number, number, number][];
}

export function sampleTerrainCurve(
  evaluate: (x: number) => number,
  options: SampleOptions
): TerrainSample[] {
  const {
    xMin,
    xMax,
    segments = 96,
    yMin = TERRAIN_Y_MIN,
    yMax = TERRAIN_Y_MAX,
  } = options;
  const count = Math.max(2, Math.floor(segments));
  const samples: TerrainSample[] = [];
  let lastValidY = 0;

  for (let i = 0; i <= count; i++) {
    const t = i / count;
    const x = xMin + (xMax - xMin) * t;
    const rawY = evaluate(x);

    if (Number.isFinite(rawY)) {
      const y = clamp(rawY, yMin, yMax);
      lastValidY = y;
      samples.push({ x, y, valid: true });
    } else {
      samples.push({ x, y: lastValidY, valid: false });
    }
  }

  return samples;
}

/**
 * Builds a watertight 3D curved stone bridge ribbon from sampled 2D points (x, y).
 * The resulting positions & indices are shared by both Three.js BufferGeometry
 * and Rapier TrimeshCollider so visuals and physics align exactly.
 */
export function createBridgeMeshData(
  samples: TerrainSample[],
  options: BridgeMeshOptions = {}
): BridgeMeshData {
  const width = options.width ?? BRIDGE_WIDTH;
  const thickness = options.thickness ?? BRIDGE_THICKNESS;
  const halfW = width / 2;
  const n = samples.length;

  if (n < 2) {
    return {
      positions: new Float32Array(0),
      normals: new Float32Array(0),
      uvs: new Float32Array(0),
      indices: new Uint32Array(0),
      leftRail: [],
      rightRail: [],
    };
  }

  // Compute cumulative arc length and 2D unit normals along curve
  const arcLengths: number[] = [0];
  const normals2D: [number, number][] = [];

  for (let i = 0; i < n; i++) {
    const prev = samples[Math.max(0, i - 1)]!;
    const next = samples[Math.min(n - 1, i + 1)]!;
    const curr = samples[i]!;

    if (i > 0) {
      const p = samples[i - 1]!;
      arcLengths.push(
        arcLengths[i - 1]! + Math.hypot(curr.x - p.x, curr.y - p.y)
      );
    }

    const dx = next.x - prev.x;
    const dy = next.y - prev.y;
    const len = Math.hypot(dx, dy) || 1;
    // Upward perpendicular normal (-dy, dx)
    normals2D.push([-dy / len, dx / len]);
  }

  const posArr: number[] = [];
  const normArr: number[] = [];
  const uvArr: number[] = [];
  const idxArr: number[] = [];

  const leftRail: [number, number, number][] = [];
  const rightRail: [number, number, number][] = [];

  for (let i = 0; i < n; i++) {
    const s = samples[i]!;
    const [nx, ny] = normals2D[i]!;
    leftRail.push([s.x + nx * 0.04, s.y + ny * 0.04, -halfW + 0.06]);
    rightRail.push([s.x + nx * 0.04, s.y + ny * 0.04, halfW - 0.06]);
  }

  const pushVertex = (
    x: number,
    y: number,
    z: number,
    nx: number,
    ny: number,
    nz: number,
    u: number,
    v: number
  ): number => {
    const idx = posArr.length / 3;
    posArr.push(x, y, z);
    normArr.push(nx, ny, nz);
    uvArr.push(u, v);
    return idx;
  };

  // 1. Top surface (2 vertices per sample)
  const topStart = posArr.length / 3;
  for (let i = 0; i < n; i++) {
    const s = samples[i]!;
    const [nx, ny] = normals2D[i]!;
    const u = arcLengths[i]! * 0.45;
    pushVertex(s.x, s.y, -halfW, nx, ny, 0, u, 0);
    pushVertex(s.x, s.y, halfW, nx, ny, 0, u, 1);
  }
  for (let i = 0; i < n - 1; i++) {
    const a = topStart + i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    idxArr.push(a, b, d, a, d, c);
  }

  // 2. Bottom surface
  const botStart = posArr.length / 3;
  for (let i = 0; i < n; i++) {
    const s = samples[i]!;
    const [nx, ny] = normals2D[i]!;
    const bx = s.x - nx * thickness;
    const by = s.y - ny * thickness;
    const u = arcLengths[i]! * 0.45;
    pushVertex(bx, by, -halfW, -nx, -ny, 0, u, 0);
    pushVertex(bx, by, halfW, -nx, -ny, 0, u, 1);
  }
  for (let i = 0; i < n - 1; i++) {
    const a = botStart + i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    idxArr.push(a, d, b, a, c, d);
  }

  // 3. Front side wall (+Z)
  const frontStart = posArr.length / 3;
  for (let i = 0; i < n; i++) {
    const s = samples[i]!;
    const [nx, ny] = normals2D[i]!;
    const bx = s.x - nx * thickness;
    const by = s.y - ny * thickness;
    const u = arcLengths[i]! * 0.45;
    pushVertex(s.x, s.y, halfW, 0, 0, 1, u, 1);
    pushVertex(bx, by, halfW, 0, 0, 1, u, 0);
  }
  for (let i = 0; i < n - 1; i++) {
    const a = frontStart + i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    idxArr.push(a, b, d, a, d, c);
  }

  // 4. Back side wall (-Z)
  const backStart = posArr.length / 3;
  for (let i = 0; i < n; i++) {
    const s = samples[i]!;
    const [nx, ny] = normals2D[i]!;
    const bx = s.x - nx * thickness;
    const by = s.y - ny * thickness;
    const u = arcLengths[i]! * 0.45;
    pushVertex(s.x, s.y, -halfW, 0, 0, -1, u, 1);
    pushVertex(bx, by, -halfW, 0, 0, -1, u, 0);
  }
  for (let i = 0; i < n - 1; i++) {
    const a = backStart + i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    idxArr.push(a, d, b, a, c, d);
  }

  // 5. Start & End caps
  const addCap = (index: number, flip: boolean) => {
    const s = samples[index]!;
    const [nx, ny] = normals2D[index]!;
    const bx = s.x - nx * thickness;
    const by = s.y - ny * thickness;
    const cx = flip ? -1 : 1;
    const base = posArr.length / 3;
    pushVertex(s.x, s.y, -halfW, cx, 0, 0, 0, 1);
    pushVertex(s.x, s.y, halfW, cx, 0, 0, 1, 1);
    pushVertex(bx, by, -halfW, cx, 0, 0, 0, 0);
    pushVertex(bx, by, halfW, cx, 0, 0, 1, 0);
    if (flip) {
      idxArr.push(base, base + 2, base + 3, base, base + 3, base + 1);
    } else {
      idxArr.push(base, base + 3, base + 2, base, base + 1, base + 3);
    }
  };

  addCap(0, true);
  addCap(n - 1, false);

  return {
    positions: new Float32Array(posArr),
    normals: new Float32Array(normArr),
    uvs: new Float32Array(uvArr),
    indices: new Uint32Array(idxArr),
    leftRail,
    rightRail,
  };
}
