import * as THREE from 'three';
import { BACKDROP, REFLECTED } from '../config/scene';
import { clamp } from '../utils/math';
import { PEOPLE_LOOP, type SceneAssets } from './assets';
import type { CameraRig } from './CameraRig';
import { makeCanvas, toTexture } from './textures/canvas';

/**
 * The library beyond the desk: a ray-traced view of a modelled room, out of
 * focus as it would be to a camera looking at the books. The engineer at the
 * table is a short loop of the same room laid over the still, so if the loop
 * is missing, paused or unwanted, he simply holds his pose.
 */
export class Backdrop {
  readonly mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private readonly video = document.createElement('video');
  private wanted = false;
  /** Where the room stands when it does not have to slide. */
  private readonly middle = BACKDROP.eye[0] + ((BACKDROP.left + BACKDROP.right) / 2) * BACKDROP.distance;

  constructor({ room }: SceneAssets) {
    const { distance, eye, left, right, bottom, top } = BACKDROP;
    // Larger than the picture, whose edges stretch into the dark around it.
    const margin = 0.5;
    const [w, h] = [(right - left) * distance, (top - bottom) * distance];
    const geometry = new THREE.PlaneGeometry(w * (1 + margin * 2), h * (1 + margin * 2));
    const uv = geometry.getAttribute('uv') as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (1 + margin * 2) - margin, uv.getY(i) * (1 + margin * 2) - margin);

    const picture = toTexture(room ? canvasOf(room) : emptyRoom());
    const { people } = BACKDROP;
    this.mesh = new THREE.Mesh(
      geometry,
      new THREE.ShaderMaterial({
        uniforms: {
          uRoom: { value: picture },
          uPeople: { value: picture },
          uPresence: { value: 0 },
          uLevel: { value: 1 },
          uPlace: { value: people.map((p) => new THREE.Vector4(...p.place)) },
          uFrame: { value: people.map((p) => new THREE.Vector4(...p.frame)) },
        },
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }`,
        fragmentShader: /* glsl */ `
          uniform sampler2D uRoom;
          uniform sampler2D uPeople;
          uniform float uPresence;
          uniform float uLevel;
          uniform vec4 uPlace[${people.length}];
          uniform vec4 uFrame[${people.length}];
          varying vec2 vUv;
          float noise(vec2 p) {
            vec3 q = fract(vec3(p.xyx) * 0.1031);
            q += dot(q, q.yzx + 33.33);
            return fract((q.x + q.y) * q.z);
          }
          void main() {
            vec3 color = texture2D(uRoom, vUv).rgb;
            if (uPresence > 0.0) {
              for (int i = 0; i < ${people.length}; i++) {
                vec2 p = (vUv - uPlace[i].xy) / (uPlace[i].zw - uPlace[i].xy);
                vec2 edge = smoothstep(0.0, 0.1, p) * smoothstep(0.0, 0.1, 1.0 - p);
                // Unlike pictures, video reaches the shader still gamma-encoded.
                vec3 moving = sRGBTransferEOTF(texture2D(uPeople, mix(uFrame[i].xy, uFrame[i].zw, clamp(p, 0.0, 1.0)))).rgb;
                color = mix(color, moving, edge.x * edge.y * uPresence);
              }
            }
            gl_FragColor = vec4(color * uLevel, 1.0);
            #include <colorspace_fragment>
            // Grain keeps the dark gradients from banding.
            gl_FragColor.rgb += (noise(gl_FragCoord.xy) - 0.5) * 0.013;
          }`,
        depthWrite: false,
      }),
    );
    this.mesh.position.set(this.middle, eye[1] + ((bottom + top) / 2) * distance, eye[2] - distance);
    this.mesh.renderOrder = -1;
    this.mesh.layers.enable(REFLECTED);

    this.video.muted = this.video.loop = this.video.playsInline = true;
    this.video.preload = 'auto';
  }

  /** Slides the room so that a squarer window does not cut the engineer off. Phones, which pan along the row, keep it still. */
  fit(rig: CameraRig): void {
    const { distance, eye, engineer, slide } = BACKDROP;
    const hidden = eye[0] + engineer * distance - rig.rightEdge(this.mesh.position.z);
    this.mesh.position.x = this.middle - clamp(hidden, 0, slide * distance) * (1 - rig.narrow);
  }

  /** Brings the engineer to life. Not part of loading: nothing waits for it. */
  begin(): void {
    this.video.addEventListener('playing', this.onPlaying, { once: true });
    this.video.addEventListener('error', () => console.warn('The engineer in the library is holding still: his loop did not load.'), { once: true });
    this.video.src = PEOPLE_LOOP;
    this.wanted = true;
    this.play();
  }

  /** The loop rests whenever the room is out of sight. */
  setActive(active: boolean): void {
    if (active === this.wanted || !this.video.src) return;
    this.wanted = active;
    if (active) this.play();
    else this.video.pause();
  }

  private play(): void {
    // Browsers may refuse autoplay, for instance to save power. The still remains.
    void this.video.play().catch(() => undefined);
  }

  private onPlaying = (): void => {
    const texture = new THREE.VideoTexture(this.video);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.minFilter = THREE.LinearFilter;
    texture.needsUpdate = true; // its first frame is ready
    const { uPeople, uPresence } = this.mesh.material.uniforms;
    uPeople.value = texture;
    // At once: the loop opens on the pose in the still, and a slow fade would show him twice as he moves.
    uPresence.value = 1;
  };

  /** `level` is how brightly the room is lit, 0..1. */
  update(level: number): void {
    this.mesh.material.uniforms.uLevel.value = level;
  }

  dispose(): void {
    this.video.pause();
    this.video.removeAttribute('src');
    this.video.load();
    const { uRoom, uPeople } = this.mesh.material.uniforms;
    uRoom.value.dispose();
    uPeople.value.dispose();
  }
}

const canvasOf = (image: HTMLImageElement): HTMLCanvasElement => {
  const { canvas, ctx } = makeCanvas(image.width, image.height);
  ctx.drawImage(image, 0, 0);
  return canvas;
};

/** Without the picture: lamplight fading into a dark room. */
function emptyRoom(): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(256, 96);
  ctx.fillStyle = '#0a0605';
  ctx.fillRect(0, 0, 256, 96);
  for (const [x, y, r] of [[70, 34, 60], [190, 44, 72], [128, 90, 90]]) {
    const pool = ctx.createRadialGradient(x, y, 0, x, y, r);
    pool.addColorStop(0, 'rgba(150,86,40,0.42)');
    pool.addColorStop(1, 'rgba(150,86,40,0)');
    ctx.fillStyle = pool;
    ctx.fillRect(0, 0, 256, 96);
  }
  return canvas;
}
