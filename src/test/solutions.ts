import type { SegmentDef } from '../core/piecewise';
import type { Shot } from './simulateRun';

export interface Solution {
  shot: Shot;
  segments: Pick<SegmentDef, 'kind' | 'a' | 'b' | 'y0'>[];
}

/**
 * Una forma de superar cada fase con todas las reliquias. Si al tocar un nivel
 * o la física deja de valer, busca otra: puede que la fase ya no tenga salida.
 */
export const SOLUTIONS: Record<string, Solution> = {
  'sine-1': {
    shot: { speed: 6.9, angle: -0.16, trapTime: 1.3 },
    segments: [
      { kind: 'line', a: -0.05, b: 0, y0: 1.5 },
      { kind: 'sin', a: 1.14, b: 0.53, y0: 1.5 },
    ],
  },
  'sine-2': {
    shot: { speed: 5.5, angle: 0.199, trapTime: 3.2 },
    segments: [
      { kind: 'sin', a: 1.07, b: 0.79, y0: 2.3 },
      { kind: 'sin', a: 1.15, b: 0.41, y0: 1 },
    ],
  },
  'fractal-1': {
    shot: { speed: 8, angle: -0.181, trapTime: 2 },
    segments: [
      { kind: 'cos', a: 1, b: 0.3, y0: 1.7 },
      { kind: 'sin', a: 1.52, b: 0.58, y0: 0.9 },
      { kind: 'line', a: -0.06, b: 0, y0: 1.4 },
    ],
  },
  'fractal-2': {
    shot: { speed: 6.2, angle: -0.192, trapTime: 3.2 },
    segments: [
      { kind: 'sin', a: -0.95, b: 1.25, y0: 2.4 },
      { kind: 'cos', a: 0.12, b: 0.29, y0: 1.5 },
      { kind: 'line', a: -0.02, b: 0, y0: 1.4 },
    ],
  },
  'gravity-1': {
    shot: { speed: 6.1, angle: -0.213, trapTime: 0.8 },
    segments: [
      { kind: 'line', a: -0.25, b: 0, y0: 2.1 },
      { kind: 'parabola', a: -0.02, b: 0.25, y0: 1.1 },
      { kind: 'parabola', a: 0.01, b: -0.22, y0: 1.8 },
    ],
  },
  'gravity-2': {
    shot: { speed: 7.6, angle: -0.195, trapTime: 0.9 },
    segments: [
      { kind: 'line', a: -0.27, b: 0, y0: 2.3 },
      { kind: 'parabola', a: -0.07, b: 0.5, y0: 1.2 },
      { kind: 'sin', a: 0.37, b: 1.66, y0: 1.6 },
    ],
  },
  'infinite-1': {
    shot: { speed: 2.6, angle: -0.077, trapTime: 2.6 },
    segments: [
      { kind: 'sin', a: -0.08, b: 2.2, y0: 0.3 },
      { kind: 'line', a: 0.72, b: 0, y0: -0.1 },
      { kind: 'tanh', a: 0.67, b: 0.55, y0: 3.1 },
      { kind: 'tanh', a: 1.21, b: 1.42, y0: 3.6 },
    ],
  },
  'infinite-2': {
    shot: { speed: 3, angle: -0.085, trapTime: 3.2 },
    segments: [
      { kind: 'sin', a: 0.53, b: 0.34, y0: 1.3 },
      { kind: 'tanh', a: -0.73, b: 2.26, y0: 1.7 },
      { kind: 'parabola', a: -0.06, b: 1.25, y0: 0.8 },
      { kind: 'sin', a: -0.15, b: 2.39, y0: 5.2 },
    ],
  },
  'chaos-1': {
    shot: { speed: 5.9, angle: -0.263, trapTime: 2 },
    segments: [
      { kind: 'sin', a: -2.23, b: 0.34, y0: 2.9 },
      { kind: 'line', a: 0.41, b: 0, y0: 0.4 },
      { kind: 'tanh', a: 0.22, b: 1.65, y0: 2.3 },
      { kind: 'parabola', a: 0.17, b: -0.49, y0: 2.5 },
    ],
  },
  'chaos-2': {
    shot: { speed: 6.2, angle: 0.021, trapTime: 1.1 },
    segments: [
      { kind: 'cos', a: -0.82, b: 0.73, y0: 0.1 },
      { kind: 'sin', a: -2.31, b: 0.56, y0: 1.3 },
      { kind: 'tanh', a: 3, b: 0.48, y0: 0.9 },
      { kind: 'parabola', a: -0.1, b: 1.28, y0: 3.7 },
    ],
  },
};
