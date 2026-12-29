import * as THREE from 'three';
import { COLORS } from '../../config/scene';
import type { ShaderPatch } from './readingLight';

const paper = new THREE.Color(COLORS.paper);
const shown = paper.clone().convertLinearToSRGB();
const vec3 = ({ r, g, b }: THREE.Color): string => `vec3(${[r, g, b].map((v) => v.toFixed(5)).join(', ')})`;

/**
 * Lights a page as blank paper, then lays the print over the finished picture,
 * as ink lies on a page. Lit together with the paper, the ink would fade to
 * brown wherever the lamp is strong; this way black stays black.
 */
export const print: ShaderPatch = {
  key: 'print',
  apply: (shader) => {
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <map_fragment>',
        `// Read a little sharper than usual: small type would soften otherwise.
        vec3 printed = texture2D(map, vMapUv, -0.6).rgb;
        diffuseColor.rgb *= ${vec3(paper)};`,
      )
      .replace(
        '#include <colorspace_fragment>',
        `#include <colorspace_fragment>
        gl_FragColor.rgb *= sRGBTransferOETF(vec4(printed, 1.0)).rgb / ${vec3(shown)};`,
      );
  },
};
