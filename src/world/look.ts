import * as THREE from 'three';

/**
 * The picture's film response. AgX keeps lamp highlights and dark wood natural
 * but is deliberately flat, so contrast is added back the way a print would.
 * A trace of static grain also hides banding in the dark parts of the room.
 */
const RESPONSE = /* glsl */ `
float grainAt( vec2 p ) {
  vec3 q = fract( vec3( p.xyx ) * 0.1031 );
  q += dot( q, q.yzx + 33.33 );
  return fract( ( q.x + q.y ) * q.z );
}

vec3 CustomToneMapping( vec3 color ) {
  vec3 v = pow( AgXToneMapping( color ), vec3( 1.0 / 2.2 ) );
  v = mix( v, v * v * ( 3.0 - 2.0 * v ), 0.42 );
  v = mix( vec3( dot( v, vec3( 0.2126, 0.7152, 0.0722 ) ) ), v, 1.1 );
  v += ( grainAt( gl_FragCoord.xy ) - 0.5 ) * 0.016;
  return pow( clamp( v, 0.0, 1.0 ), vec3( 2.2 ) );
}`;

const PLACEHOLDER = 'vec3 CustomToneMapping( vec3 color ) { return color; }';

export function applyLook(renderer: THREE.WebGLRenderer): void {
  const chunk = THREE.ShaderChunk.tonemapping_pars_fragment;
  if (chunk.includes(PLACEHOLDER)) THREE.ShaderChunk.tonemapping_pars_fragment = chunk.replace(PLACEHOLDER, RESPONSE);
  renderer.toneMapping = THREE.CustomToneMapping;
  renderer.toneMappingExposure = 1;
}
