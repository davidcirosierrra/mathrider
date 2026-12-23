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
    shot: { speed: 8.5, angle: 0.205, bladeTime: 0.9 },
    segments: [
      { kind: 'line', a: -0.12, b: 0, y0: 2.2 },
      { kind: 'line', a: -0.09, b: 0.6, y0: 1.5 },
    ],
  },
  'sine-2': {
    shot: { speed: 8.3, angle: -0.115, bladeTime: 1.5 },
    segments: [
      { kind: 'line', a: 0, b: 0.55, y0: 2.4 },
      { kind: 'line', a: -0.3, b: 0, y0: 2.4 },
    ],
  },
  'fractal-1': {
    shot: { speed: 8.2, angle: -0.187, bladeTime: 3 },
    segments: [
      { kind: 'line', a: -0.19, b: 0, y0: 2.5 },
      { kind: 'line', a: 0.02, b: 0, y0: 1.6 },
      { kind: 'line', a: -0.11, b: 0, y0: 1.7 },
    ],
  },
  'fractal-2': {
    shot: { speed: 8.2, angle: -0.156, bladeTime: 3.1 },
    segments: [
      { kind: 'line', a: -0.22, b: 0, y0: 2.6 },
      { kind: 'line', a: -0.24, b: 0, y0: 1.6 },
      { kind: 'sin', a: 0, b: 0.89, y0: 0.5 },
    ],
  },
  'gravity-1': {
    shot: { speed: 5.3, angle: 0.171, bladeTime: 2.7 },
    segments: [
      { kind: 'parabola', a: 0.06, b: -0.57, y0: 3.5 },
      { kind: 'line', a: -0.27, b: 0, y0: 2.2 },
      { kind: 'sin', a: -0.7, b: 0.9, y0: 0.8 },
    ],
  },
  'gravity-2': {
    shot: { speed: 7.8, angle: -0.101, bladeTime: 0.5 },
    segments: [
      { kind: 'line', a: -0.21, b: 0, y0: 3.1 },
      { kind: 'line', a: -0.21, b: 0, y0: 2 },
      { kind: 'parabola', a: -0.07, b: 0.57, y0: 0.8 },
    ],
  },
  'infinite-1': {
    shot: { speed: 6.3, angle: -0.026, bladeTime: 1.7 },
    segments: [
      { kind: 'sin', a: -0.7, b: 0.32, y0: 2.6 },
      { kind: 'line', a: -0.19, b: 0, y0: 1.4 },
      { kind: 'line', a: 0.01, b: 0, y0: 0.5 },
      { kind: 'sin', a: 0.2, b: 0.78, y0: 0.5 },
    ],
  },
  'infinite-2': {
    shot: { speed: 7.3, angle: -0.039, bladeTime: 3.2 },
    segments: [
      { kind: 'line', a: -0.31, b: 0, y0: 2.6 },
      { kind: 'parabola', a: 0.04, b: -0.04, y0: 1.1 },
      { kind: 'sin', a: 0.8, b: 0.62, y0: 1.8 },
      { kind: 'parabola', a: 0.08, b: -0.7, y0: 1.9 },
    ],
  },
  'chaos-1': {
    shot: { speed: 7.8, angle: -0.188, bladeTime: 0.4 },
    segments: [
      { kind: 'parabola', a: 0.04, b: -0.31, y0: 2.8 },
      { kind: 'line', a: -0.1, b: 0, y0: 2.3 },
      { kind: 'line', a: -0.17, b: 0, y0: 1.8 },
      { kind: 'tanh', a: -0.9, b: 1.26, y0: 0.9 },
    ],
  },
  'chaos-2': {
    shot: { speed: 6.9, angle: 0.047, bladeTime: 2.5 },
    segments: [
      { kind: 'line', a: -0.29, b: 0, y0: 3.1 },
      { kind: 'tanh', a: -1.5, b: 1.25, y0: 1.5 },
      { kind: 'sin', a: 0.4, b: 1.22, y0: 0 },
      { kind: 'parabola', a: -0.13, b: 0.76, y0: -0.1 },
    ],
  },
};
