import * as THREE from 'three';
import { DESK, READING, REFLECTED } from '../../config/scene';
import { seeded } from '../../utils/math';
import type { SceneAssets } from '../assets';
import { receiveReadingLight, type ShaderPatch } from '../reading/readingLight';
import { bind } from '../textures/bindings';
import { makeCanvas, toTexture, type Ctx } from '../textures/canvas';
import { Lamp } from './Lamp';
import { Mirror } from './Mirror';
import { Portrait } from './Portrait';

/** Something standing on the desk, as an upright box seen from above. */
export interface Footprint {
  x: number;
  z: number;
  halfWidth: number;
  halfDepth: number;
  /** Rotation about the vertical axis. */
  turn: number;
  /** 0 when it is lifted clear of the desk. */
  strength: number;
}

const FOOTPRINTS = 9;

/** Size, in world units, that one copy of the photographed wood covers. */
const WOOD_REPEAT = 11;

/** The one desk: lacquered mahogany, a tooled leather inset, the lamp and the photograph. */
export class Desk {
  readonly group = new THREE.Group();
  readonly lamp: Lamp;
  readonly mirror: Mirror;
  readonly portrait: Portrait;
  private readonly contact = {
    uFeet: { value: Array.from({ length: FOOTPRINTS }, () => new THREE.Vector4(0, 0, 1, 1)) },
    uFeetPose: { value: Array.from({ length: FOOTPRINTS }, () => new THREE.Vector3(1, 0, 0)) },
  };

  constructor(assets: SceneAssets, options: { shadowSize: number; mirrorResolution: number; leatherWidth: number }) {
    this.mirror = new Mirror(options.mirrorResolution);
    this.lamp = new Lamp(options.shadowSize);
    this.portrait = new Portrait(assets.photo, assets.deskColor);
    this.group.add(this.top(assets), this.leather(options.leatherWidth), pen(), this.portrait.group, this.lamp.group);
  }

  setFootprint(index: number, foot: Footprint): void {
    this.contact.uFeet.value[index].set(foot.x, foot.z, foot.halfWidth, foot.halfDepth);
    this.contact.uFeetPose.value[index].set(Math.cos(foot.turn), Math.sin(foot.turn), foot.strength);
  }

  private top({ deskColor, deskRough }: SceneAssets): THREE.Mesh {
    const depth = DESK.front - DESK.back;
    const geometry = new THREE.PlaneGeometry(DESK.width, depth).rotateX(-Math.PI / 2).translate(0, 0, (DESK.front + DESK.back) / 2);
    // Grain runs along the length of the desk.
    const position = geometry.getAttribute('position');
    const uv = geometry.getAttribute('uv') as THREE.BufferAttribute;
    for (let i = 0; i < position.count; i++) uv.setXY(i, position.getZ(i) / WOOD_REPEAT + 0.13, position.getX(i) / WOOD_REPEAT + 0.4);

    const color = deskColor ? toTexture(copy(deskColor)) : toTexture(paintedWood());
    const rough = deskRough ? toTexture(copy(deskRough), false) : null;
    for (const texture of [color, rough]) {
      if (!texture) continue;
      texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
      texture.anisotropy = 16;
    }
    const material = new THREE.MeshStandardMaterial({ map: color, roughnessMap: rough, roughness: rough ? 0.72 : 0.34, envMapIntensity: 1 });
    const mesh = new THREE.Mesh(geometry, receiveReadingLight(material, this.shading(true)));
    mesh.receiveShadow = true;
    return mesh;
  }

  /** Leather writing surface, let in flush with the wood and tooled in gold around its edge. */
  private leather(width: number): THREE.Mesh {
    const { width: w, depth: d, radius: r, color } = DESK.leather;
    const shape = new THREE.Shape();
    const [x, y] = [w / 2, d / 2];
    shape.moveTo(-x + r, -y).lineTo(x - r, -y).quadraticCurveTo(x, -y, x, -y + r).lineTo(x, y - r).quadraticCurveTo(x, y, x - r, y);
    shape.lineTo(-x + r, y).quadraticCurveTo(-x, y, -x, y - r).lineTo(-x, -y + r).quadraticCurveTo(-x, -y, -x + r, -y);
    const geometry = new THREE.ShapeGeometry(shape, 6);
    const position = geometry.getAttribute('position');
    const uv = geometry.getAttribute('uv') as THREE.BufferAttribute;
    for (let i = 0; i < position.count; i++) uv.setXY(i, position.getX(i) / w + 0.5, position.getY(i) / d + 0.5);
    geometry.rotateX(-Math.PI / 2);

    const maps = bind({
      width,
      height: Math.round((width * d) / w),
      binding: 'leather',
      cloth: color,
      inkColor: '#000',
      foilColor: '#d9ac5c',
      seed: 404,
      grain: 0.42,
      age: 0.3,
      paint: ({ foil, blind }) => tooling(foil, blind, width / w),
    });
    const material = new THREE.MeshStandardMaterial({
      map: maps.map,
      roughnessMap: maps.surface,
      metalnessMap: maps.surface,
      normalMap: maps.normal,
      roughness: 1.35,
      metalness: 1,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const mesh = new THREE.Mesh(geometry, receiveReadingLight(material, this.shading(false)));
    mesh.position.set(READING.x, 0.004, READING.z);
    mesh.receiveShadow = true;
    return mesh;
  }

  /** Contact shadow around whatever stands on the desk and, for the lacquer, its reflection. */
  private shading(reflective: boolean): ShaderPatch {
    return {
      key: `desk-${reflective}`,
      apply: (shader) => {
        Object.assign(shader.uniforms, this.contact, reflective ? this.mirror.uniforms : {});
        shader.fragmentShader = shader.fragmentShader
          .replace(
            'uniform float uSpotStrength;',
            `uniform float uSpotStrength;
            uniform vec4 uFeet[${FOOTPRINTS}];
            uniform vec3 uFeetPose[${FOOTPRINTS}];
            ${reflective ? 'uniform sampler2D uMirror; uniform mat4 uMirrorMatrix; uniform float uMirrorAmount;' : ''}

            /** How open to the room a point of the desk is. */
            float openness(vec2 p) {
              float open = 1.0;
              for (int i = 0; i < ${FOOTPRINTS}; i++) {
                vec2 d = p - uFeet[i].xy;
                vec3 pose = uFeetPose[i];
                vec2 q = abs(vec2(pose.x * d.x - pose.y * d.y, pose.y * d.x + pose.x * d.y)) - uFeet[i].zw;
                float away = length(max(q, 0.0));
                open *= 1.0 - pose.z * (0.5 * exp(-away * 2.3) + 0.42 * exp(-away * 13.0));
              }
              return open;
            }`,
          )
          .replace(
            '#include <aomap_fragment>',
            `#include <aomap_fragment>
            {
              float open = openness(vSpotWorld.xz);
              reflectedLight.indirectDiffuse *= open;
              reflectedLight.directDiffuse *= mix(1.0, open, 0.55);
              reflectedLight.indirectSpecular *= mix(1.0, open, 0.6);
              ${reflective ? REFLECTION : ''}
            }`,
          );
      },
    };
  }

  dispose(): void {
    this.mirror.dispose();
  }
}

/** Five taps of the mirrored image, blurred by the wood's own roughness, weighted by viewing angle. */
const REFLECTION = /* glsl */ `
  vec4 clip = uMirrorMatrix * vec4(vSpotWorld, 1.0);
  vec2 at = clip.xy / clip.w;
  float blur = 0.6 + material.roughness * 5.2;
  vec2 spread = exp2(blur) * 0.85 / vec2(textureSize(uMirror, 0));
  vec4 image = textureLod(uMirror, at, blur) * 0.32;
  image += textureLod(uMirror, at + spread * vec2(0.9, 0.35), blur) * 0.17;
  image += textureLod(uMirror, at + spread * vec2(-0.35, 0.9), blur) * 0.17;
  image += textureLod(uMirror, at + spread * vec2(-0.9, -0.35), blur) * 0.17;
  image += textureLod(uMirror, at + spread * vec2(0.35, -0.9), blur) * 0.17;
  float grazing = pow(1.0 - saturate(dot(geometryNormal, geometryViewDir)), 4.6);
  float polish = (0.05 + 0.72 * grazing) * (1.0 - material.roughness * 0.6);
  reflectedLight.indirectSpecular *= 1.0 - image.a * uMirrorAmount;
  reflectedLight.indirectSpecular += image.rgb * polish * uMirrorAmount;`;

const copy = (image: HTMLImageElement): HTMLCanvasElement => {
  const { canvas, ctx } = makeCanvas(image.width, image.height);
  ctx.drawImage(image, 0, 0);
  return canvas;
};

/** Gilt border: a rolled chain of lozenges between fine rules. */
function tooling(foil: Ctx, blind: Ctx, unit: number): void {
  const { width: w, height: h } = foil.canvas;
  const frame = (ctx: Ctx, inset: number, thickness: number): void => {
    ctx.lineWidth = thickness * unit;
    ctx.strokeRect(inset * unit, inset * unit, w - inset * unit * 2, h - inset * unit * 2);
  };
  frame(foil, 0.11, 0.012);
  frame(foil, 0.15, 0.005);
  frame(foil, 0.31, 0.005);
  frame(blind, 0.36, 0.012);
  const run = (x0: number, y0: number, x1: number, y1: number): void => {
    const length = Math.hypot(x1 - x0, y1 - y0);
    const count = Math.round(length / (0.115 * unit));
    for (let i = 0; i <= count; i++) {
      const [x, y] = [x0 + ((x1 - x0) * i) / count, y0 + ((y1 - y0) * i) / count];
      const big = i % 2 === 0;
      foil.beginPath();
      if (big) {
        const [a, b] = x0 === x1 ? [0.026, 0.043] : [0.043, 0.026];
        foil.moveTo(x - a * unit, y);
        foil.lineTo(x, y - b * unit);
        foil.lineTo(x + a * unit, y);
        foil.lineTo(x, y + b * unit);
      } else foil.arc(x, y, 0.011 * unit, 0, Math.PI * 2);
      foil.fill();
    }
  };
  const inset = 0.23 * unit;
  run(inset, inset, w - inset, inset);
  run(inset, h - inset, w - inset, h - inset);
  run(inset, inset, inset, h - inset);
  run(w - inset, inset, w - inset, h - inset);
}

/** Stand-in grain, used only if the photographed wood cannot be loaded. */
function paintedWood(): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(1024, 1024);
  ctx.fillStyle = '#3c1d10';
  ctx.fillRect(0, 0, 1024, 1024);
  const random = seeded(12);
  for (let i = 0; i < 520; i++) {
    const x0 = random() * 1100 - 40;
    ctx.strokeStyle = random() < 0.62 ? `rgba(20,8,4,${0.05 + random() * 0.24})` : `rgba(140,78,44,${0.04 + random() * 0.13})`;
    ctx.lineWidth = 0.7 + random() * 3;
    ctx.beginPath();
    for (let y = -20; y <= 1044; y += 24) ctx.lineTo(x0 + Math.sin(y * 0.004 + x0 * 0.006) * 22 + Math.sin(y * 0.013 + x0) * 3, y);
    ctx.stroke();
  }
  return canvas;
}

function pen(): THREE.Group {
  const group = new THREE.Group();
  const resin = new THREE.MeshPhysicalMaterial({ color: '#0d0909', roughness: 0.24, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 1.6 });
  const gold = new THREE.MeshStandardMaterial({ color: '#c79a4d', metalness: 1, roughness: 0.26, envMapIntensity: 1.6 });
  // One continuous turned body, then the fittings.
  const barrel: [number, number][] = [[0, -0.72], [0.03, -0.72], [0.052, -0.69], [0.066, -0.5], [0.074, -0.2], [0.076, 0.1], [0.07, 0.3], [0.056, 0.36], [0.05, 0.56], [0.054, 0.6], [0.034, 0.61], [0, 0.61]];
  const body = new THREE.Mesh(new THREE.LatheGeometry(barrel.map(([x, y]) => new THREE.Vector2(x, y)), 28), resin);
  const nib = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.22, 16).scale(1, 1, 0.4), gold);
  nib.position.y = 0.71;
  group.add(body, nib);
  for (const [y, r, h] of [[0.31, 0.074, 0.03], [0.1, 0.0785, 0.014], [-0.66, 0.06, 0.016]]) {
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 28), gold);
    ring.position.y = y;
    group.add(ring);
  }
  group.traverse((o) => {
    o.castShadow = true;
    o.layers.enable(REFLECTED);
  });
  group.rotation.set(-Math.PI / 2, 0, -0.5);
  group.position.set(2.78, 0.078, 2.62);
  return group;
}
