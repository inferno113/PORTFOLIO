import * as THREE from 'three';
import { LAMP } from '../config/scene';
import { seeded } from '../utils/math';
import { makeCanvas, toTexture } from './textures/canvas';

/** Motes drifting through the lamp's beam. They exist only where there is light to show them. */
export class Dust {
  readonly points: THREE.Points<THREE.BufferGeometry, THREE.PointsMaterial>;
  private readonly time = { value: 0 };

  constructor(count: number) {
    const random = seeded(5);
    const head = new THREE.Vector3(...LAMP.head);
    const beam = new THREE.Vector3(...LAMP.aim).sub(head);
    const across = new THREE.Vector3(0, 0, 1).cross(beam).normalize();
    const over = beam.clone().cross(across).normalize();
    const positions = new Float32Array(count * 3);
    const p = new THREE.Vector3();
    for (let i = 0; i < count; i++) {
      const s = 0.12 + random() * 0.62;
      const angle = random() * Math.PI * 2;
      const r = Math.sqrt(random()) * (0.7 + s * 1.7);
      p.copy(head).addScaledVector(beam, s).addScaledVector(across, Math.cos(angle) * r).addScaledVector(over, Math.sin(angle) * r);
      p.y = Math.max(p.y, 0.7);
      p.toArray(positions, i * 3);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const material = new THREE.PointsMaterial({ map: mote(), color: '#ffd9a4', size: 0.036, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
    material.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = this.time;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float uTime;')
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          float seed = position.x * 3.1 + position.z * 7.7;
          transformed += vec3(sin(uTime * 0.23 + seed), sin(uTime * 0.17 + seed * 1.7), cos(uTime * 0.19 + seed)) * 0.42;`,
        );
    };
    this.points = new THREE.Points(geometry, material);
    this.points.frustumCulled = false;
    this.points.visible = false;
  }

  update(time: number, level: number): void {
    this.time.value = time;
    this.points.material.opacity = level * 0.75;
    this.points.visible = level > 0.01;
  }
}

function mote(): THREE.Texture {
  const { canvas, ctx } = makeCanvas(32, 32);
  const glow = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
  glow.addColorStop(0, 'rgba(255,255,255,1)');
  glow.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 32, 32);
  return toTexture(canvas);
}
