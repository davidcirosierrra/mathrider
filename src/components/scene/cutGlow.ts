import { useEffect, useState } from 'react';
import * as THREE from 'three';
import type { ObstacleDef } from '../../core/levels';
import { evaluateSegments } from '../../core/piecewise';
import { CUT_SAMPLES, getCutHeights, NO_CUT } from '../../core/trapContact';
import { useGameStore } from '../../store/gameStore';

/**
 * Corte al rojo vivo donde un tramo atraviesa una trampa. Va en el sombreador
 * del propio material: una pieza encima se mezclaría con la piedra.
 */
interface CutUniforms {
  cutHeights: { value: Float32Array };
  /** Extremo izquierdo y ancho de la trampa. */
  cutRange: { value: THREE.Vector2 };
}

const VERTEX_HEAD = `
varying vec2 vCutPosition;
`;
const VERTEX_BODY = `
vCutPosition = (modelMatrix * vec4(transformed, 1.0)).xy;
`;
const FRAGMENT_HEAD = `
varying vec2 vCutPosition;
uniform float cutHeights[${CUT_SAMPLES}];
uniform vec2 cutRange;
`;
const FRAGMENT_BODY = `
{
  float at = clamp((vCutPosition.x - cutRange.x) / cutRange.y, 0.0, 1.0)
    * float(${CUT_SAMPLES - 1});
  int left = int(floor(at));
  int right = min(left + 1, ${CUT_SAMPLES - 1});
  float a = cutHeights[left];
  float b = cutHeights[right];
  const float none = float(${NO_CUT});
  float deck = a == none ? b : b == none ? a : mix(a, b, fract(at));
  float above = vCutPosition.y - deck;
  if (deck != none && above > -0.06) {
    float d = max(above, 0.0);
    // Ancha: visto desde abajo, el canto del puente tapa el arranque
    float glow = 1.0 - smoothstep(0.12, 0.8, d);
    float core = 1.0 - smoothstep(0.08, 0.24, d);
    gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.95, 0.12, 0.04), 0.92 * glow);
    gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(1.0, 0.72, 0.32), 0.9 * core);
  }
}
`;

export interface CutGlow {
  onBeforeCompile: (shader: THREE.WebGLProgramParametersWithUniforms) => void;
  customProgramCacheKey: () => string;
}

function createCutGlow() {
  const uniforms: CutUniforms = {
    cutHeights: { value: new Float32Array(CUT_SAMPLES).fill(NO_CUT) },
    cutRange: { value: new THREE.Vector2(0, 1) },
  };
  const material: CutGlow = {
    onBeforeCompile: (shader) => {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader =
        VERTEX_HEAD +
        shader.vertexShader.replace(
          '#include <project_vertex>',
          `#include <project_vertex>${VERTEX_BODY}`
        );
      // Al final, ya en color de pantalla: ni las sombras lo apagan
      shader.fragmentShader =
        FRAGMENT_HEAD +
        shader.fragmentShader.replace(
          '#include <dithering_fragment>',
          `#include <dithering_fragment>${FRAGMENT_BODY}`
        );
    },
    customProgramCacheKey: () => 'cut-glow',
  };
  const update = ({
    from,
    width,
    heights,
  }: ReturnType<typeof getCutHeights>) => {
    uniforms.cutHeights.value.set(heights);
    uniforms.cutRange.value.set(from, width);
  };
  return { material, update };
}

/** Propiedades para los materiales de la trampa; solo brillan al editar. */
export function useCutGlow(obs: ObstacleDef): CutGlow {
  const segments = useGameStore((s) => s.segments);
  const isEditing = useGameStore((s) => s.status === 'idle');
  const [{ material, update }] = useState(createCutGlow);

  useEffect(() => {
    update(getCutHeights(obs, isEditing ? evaluateSegments(segments) : []));
  }, [obs, segments, isEditing, update]);

  return material;
}
