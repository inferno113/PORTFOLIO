import * as THREE from 'three';
import { COLORS, SPOTLIGHT } from '../../config/scene';
import { damp } from '../../utils/math';

/**
 * The cursor-following reading light. It is evaluated per pixel in world space
 * inside each material's own lighting, so it brightens the actual paper, ink,
 * cover and desk, and passes continuously across the gutter.
 */
const uniforms = {
  uSpotPosition: { value: new THREE.Vector3() },
  uSpotColor: { value: new THREE.Color(COLORS.spotlight) },
  uSpotRadius: { value: SPOTLIGHT.radius as number },
  uSpotStrength: { value: 0 },
};

type Shader = THREE.WebGLProgramParametersWithUniforms;

/** A further change to the material's shader. Materials sharing a key share a program. */
export interface ShaderPatch {
  key: string;
  apply: (shader: Shader) => void;
}

/**
 * Adds the reading light to a standard material. The world position is
 * available to further patches as `vSpotWorld`.
 */
export function receiveReadingLight<T extends THREE.MeshStandardMaterial>(material: T, patch?: ShaderPatch): T {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vSpotWorld;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvSpotWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vSpotWorld;
        uniform vec3 uSpotPosition;
        uniform vec3 uSpotColor;
        uniform float uSpotRadius;
        uniform float uSpotStrength;`,
      )
      .replace(
        '#include <lights_fragment_end>',
        `#include <lights_fragment_end>
        {
          float d = distance(vSpotWorld, uSpotPosition) / uSpotRadius;
          // Bright core plus a wide feathered skirt: no visible edge anywhere.
          float glow = 0.62 * exp(-d * d * 1.7) + 0.38 * exp(-d * d * 0.42);
          reflectedLight.directDiffuse += diffuseColor.rgb * uSpotColor * glow * uSpotStrength;
        }`,
      );
    patch?.apply(shader);
  };
  material.customProgramCacheKey = () => `reading-light:${patch?.key ?? ''}`;
  return material;
}

/** Moves the light towards the cursor with a little inertia. */
export class ReadingLight {
  private readonly target = new THREE.Vector3();
  private active = false;

  aim(point: THREE.Vector3 | null): void {
    if (point) {
      // Appear under the cursor rather than sweeping in from the last position.
      if (!this.active && uniforms.uSpotStrength.value < 0.05) uniforms.uSpotPosition.value.copy(point);
      this.target.copy(point);
    }
    this.active = point !== null;
  }

  update(dt: number): void {
    uniforms.uSpotPosition.value.lerp(this.target, damp(SPOTLIGHT.follow, dt));
    const strength = uniforms.uSpotStrength;
    strength.value += ((this.active ? SPOTLIGHT.intensity : 0) - strength.value) * damp(SPOTLIGHT.fade, dt);
  }

  get strength(): number {
    return uniforms.uSpotStrength.value;
  }
}
