import * as THREE from 'three';
import { COLORS, REFLECTED } from '../../config/scene';

const FLIP_WORLD = new THREE.Matrix4().makeScale(1, -1, 1);
const FLIP_VIEW = new THREE.Matrix4().makeScale(-1, 1, 1);
const TO_UV = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);

/**
 * The lacquered desk top (the plane y = 0) as a mirror. Everything on the
 * REFLECTED layer is drawn upside down into a small texture; its mipmaps give
 * the polish its softness.
 */
export class Mirror {
  readonly uniforms = {
    uMirror: { value: null as THREE.Texture | null },
    uMirrorMatrix: { value: new THREE.Matrix4() },
    uMirrorAmount: { value: 1 },
  };
  private readonly target: THREE.WebGLRenderTarget;
  private readonly camera = new THREE.PerspectiveCamera();

  constructor(private readonly resolution: number) {
    this.target = new THREE.WebGLRenderTarget(2, 2, {
      type: THREE.HalfFloatType,
      generateMipmaps: true,
      minFilter: THREE.LinearMipmapLinearFilter,
    });
    this.uniforms.uMirror.value = this.target.texture;
    this.camera.matrixAutoUpdate = this.camera.matrixWorldAutoUpdate = false;
    this.camera.layers.set(REFLECTED);
  }

  resize(width: number, height: number): void {
    this.target.setSize(Math.max(2, Math.round(width * this.resolution)), Math.max(2, Math.round(height * this.resolution)));
  }

  /** Directs drawing into the mirror, so that shaders can be compiled for it. */
  bind(renderer: THREE.WebGLRenderer): void {
    renderer.setRenderTarget(this.target);
  }

  render(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera): void {
    const { camera: mirrored } = this;
    // Mirroring the view as well as the world keeps triangles facing the right way.
    mirrored.matrixWorld.multiplyMatrices(FLIP_WORLD, camera.matrixWorld).multiply(FLIP_VIEW);
    mirrored.matrixWorldInverse.copy(mirrored.matrixWorld).invert();
    mirrored.projectionMatrix.copy(camera.projectionMatrix);
    mirrored.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
    this.uniforms.uMirrorMatrix.value.copy(TO_UV).multiply(mirrored.projectionMatrix).multiply(mirrored.matrixWorldInverse);

    const shadows = renderer.shadowMap.autoUpdate;
    renderer.shadowMap.autoUpdate = false;
    renderer.setClearColor(0x000000, 0);
    renderer.setRenderTarget(this.target);
    renderer.clear();
    renderer.render(scene, mirrored);
    renderer.setRenderTarget(null);
    renderer.setClearColor(COLORS.background, 1);
    renderer.shadowMap.autoUpdate = shadows;
  }

  dispose(): void {
    this.target.dispose();
  }
}
