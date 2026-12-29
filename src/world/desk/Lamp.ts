import * as THREE from 'three';
import { COLORS, LAMP, LIGHT, REFLECTED } from '../../config/scene';
import { seeded, smoothstep } from '../../utils/math';
import { makeCanvas, toTexture } from '../textures/canvas';

const DOWN = new THREE.Vector3(0, -1, 0);

/** Fingerprints, polish and tarnish: brass is never evenly shiny. */
function tarnish(): THREE.Texture {
  const { canvas, ctx } = makeCanvas(256, 256);
  const random = seeded(88);
  ctx.fillStyle = 'rgb(0,96,255)';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 260; i++) {
    const [x, y, r] = [random() * 256, random() * 256, 4 + random() ** 2 * 46];
    const cloud = ctx.createRadialGradient(x, y, 0, x, y, r);
    const g = random() < 0.6 ? 170 : 58;
    cloud.addColorStop(0, `rgba(0,${g},255,${0.1 + random() * 0.24})`);
    cloud.addColorStop(1, `rgba(0,${g},255,0)`);
    ctx.fillStyle = cloud;
    ctx.fillRect(0, 0, 256, 256);
  }
  const texture = toTexture(canvas, false);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

function glow(): THREE.Texture {
  const { canvas, ctx } = makeCanvas(256, 256);
  const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, 'rgba(255,240,214,1)');
  g.addColorStop(0.1, 'rgba(255,214,150,0.62)');
  g.addColorStop(0.32, 'rgba(255,178,92,0.17)');
  g.addColorStop(1, 'rgba(255,150,60,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  return toTexture(canvas);
}

/**
 * Antique brass desk lamp on a swan neck. The light sources sit inside the
 * shade, whose enamel lining and beam are what the visitor sees switch on.
 */
export class Lamp {
  readonly group = new THREE.Group();
  readonly light: THREE.SpotLight;
  private readonly spill: THREE.PointLight;
  private readonly bulb: THREE.MeshStandardMaterial;
  private readonly lining: THREE.MeshStandardMaterial;
  private readonly halo: THREE.Sprite;
  private readonly beam: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private readonly facing = new THREE.Vector3();
  private readonly toCamera = new THREE.Vector3();
  private level = 0;

  constructor(shadowSize: number) {
    const finish = tarnish();
    const brass = new THREE.MeshStandardMaterial({ color: '#a98a44', metalness: 1, roughness: 1, roughnessMap: finish, envMapIntensity: 1.7 });
    this.lining = new THREE.MeshStandardMaterial({ color: '#efe2c6', roughness: 0.5, side: THREE.BackSide, emissive: '#ffb765', emissiveIntensity: 0 });
    this.bulb = new THREE.MeshStandardMaterial({ color: '#d9cdb4', roughness: 0.12, emissive: '#ffe0b0', emissiveIntensity: 0 });

    const base = new THREE.Vector3(...LAMP.base);
    const head = new THREE.Vector3(...LAMP.head).sub(base);
    const direction = this.facing.set(...LAMP.aim).sub(new THREE.Vector3(...LAMP.head)).normalize().clone();

    const lathe = (points: [number, number][], material: THREE.Material, segments = 56): THREE.Mesh => {
      const mesh = new THREE.Mesh(new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), segments), material);
      mesh.castShadow = mesh.receiveShadow = true;
      return mesh;
    };

    // Weighted foot with turned mouldings.
    const foot = lathe(
      [[0, 0], [0.98, 0], [1.02, 0.03], [1.02, 0.07], [0.97, 0.11], [0.9, 0.12], [0.88, 0.15], [0.84, 0.17], [0.66, 0.2], [0.42, 0.26], [0.27, 0.35], [0.21, 0.46], [0.2, 0.52], [0.25, 0.55], [0.26, 0.59], [0.21, 0.63], [0.13, 0.67], [0.1, 0.8]],
      brass,
    );
    const crown = head.clone().addScaledVector(direction, -0.5);
    const neckPath = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.7, 0),
      new THREE.Vector3(-0.02, 1.7, 0.04),
      new THREE.Vector3(-0.02, 2.75, 0.24),
      new THREE.Vector3(0.16, 3.5, 0.62),
      crown.clone().addScaledVector(direction, -0.42).add(new THREE.Vector3(0.02, 0.1, 0)),
      crown,
    ]);
    const neck = new THREE.Mesh(new THREE.TubeGeometry(neckPath, 90, 0.066, 14), brass);
    neck.castShadow = true;
    const collar = lathe([[0, 0], [0.115, 0], [0.135, 0.03], [0.135, 0.09], [0.115, 0.12], [0, 0.12]], brass, 24);
    collar.position.set(-0.02, 1.62, 0.035);
    const knob = lathe([[0, 0], [0.07, 0], [0.09, 0.02], [0.09, 0.09], [0.06, 0.12], [0, 0.12]], brass, 20);
    knob.position.set(0.42, 0.24, 0.42);

    // Shade: a deep spun dome with a rolled lip, enamelled inside.
    const shade = new THREE.Group();
    shade.position.copy(head);
    shade.quaternion.setFromUnitVectors(DOWN, direction);
    // From the lip up to the crown.
    const profile: [number, number][] = [];
    for (let i = 18; i >= 0; i--) {
      const a = (i / 18) * (Math.PI / 2);
      profile.push([0.14 + 0.64 * Math.sin(a) ** 0.92, 0.42 - 0.8 * (1 - Math.cos(a)) ** 0.86]);
    }
    const dome = lathe(profile, brass);
    const lining = lathe(profile.map(([x, y]) => [x * 0.982, y - 0.008]), this.lining);
    lining.castShadow = false;
    const lip = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.022, 10, 64).rotateX(Math.PI / 2), brass);
    lip.position.y = -0.38;
    const cap = lathe([[0.14, 0.41], [0.17, 0.43], [0.16, 0.48], [0.1, 0.52], [0.09, 0.6], [0.05, 0.65], [0, 0.66]], brass, 28);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.17, 24, 18), this.bulb);
    bulb.position.y = -0.06;
    shade.add(dome, lining, lip, cap, bulb);

    const [aim, source] = [new THREE.Vector3(...LAMP.aim).sub(base), new THREE.Vector3(...LAMP.source).sub(base)];
    // Fades slowly with distance and has no edge: a soft pool over both pages.
    this.light = new THREE.SpotLight(COLORS.lamp, 0, 30, 1.05, 1, 0.7);
    this.light.position.copy(source);
    this.light.target.position.copy(aim);
    this.light.castShadow = true;
    this.light.shadow.mapSize.setScalar(shadowSize);
    // Starts below the shade, which would otherwise shadow the desk itself.
    this.light.shadow.camera.near = 3.6;
    this.light.shadow.camera.far = 16;
    this.light.shadow.bias = -0.0005;
    this.light.shadow.normalBias = 0.018;
    this.light.shadow.radius = 6;

    // What escapes around the shade: lights the lining, the neck and the nearest books.
    this.spill = new THREE.PointLight(COLORS.lamp, 0, 11, 1.9);
    this.spill.position.copy(head).addScaledVector(direction, 0.36);

    this.halo = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: glow(), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }),
    );
    this.halo.position.copy(head).addScaledVector(direction, 0.3);
    this.halo.scale.setScalar(6.4);

    this.beam = beam();
    this.beam.position.copy(head).addScaledVector(direction, 0.42);
    this.beam.quaternion.copy(shade.quaternion);

    this.group.add(foot, neck, collar, knob, shade, this.light, this.light.target, this.spill, this.halo, this.beam);
    this.group.position.copy(base);
    for (const part of [foot, neck, collar, knob, shade]) part.traverse((o) => o.layers.enable(REFLECTED));
    for (const source of [this.light, this.spill]) source.layers.enable(REFLECTED);
    this.brightness = 0;
  }

  /** 0 off, 1 fully lit. */
  get brightness(): number {
    return this.level;
  }

  set brightness(value: number) {
    // The lights always stay in the scene: adding one would rebuild every shader, mid-animation.
    this.level = value;
    this.light.intensity = value * LIGHT.lamp;
    this.spill.intensity = value * LIGHT.lampSpill;
    this.lining.emissiveIntensity = value * 1.5;
    this.bulb.emissiveIntensity = value * 14;
  }

  /** The glow is strongest looking into the shade. From above, over an open book, glow and beam would veil the page: both go. */
  update(camera: THREE.Camera, time: number): void {
    this.toCamera.copy(camera.position).sub(this.group.position).sub(this.halo.position).normalize();
    const into = smoothstep(-0.35, 0.75, this.toCamera.dot(this.facing));
    const level = 1 - smoothstep(0.3, 0.62, this.toCamera.y);
    this.halo.material.opacity = this.level * (0.12 * level + 0.88 * into) * 0.7;
    this.halo.visible = this.beam.visible = this.level > 0.01;
    const { uniforms } = this.beam.material;
    uniforms.uStrength.value = this.level * level;
    uniforms.uTime.value = time;
  }
}

/** The lamp's light caught by dusty air. Soft at every edge, and adds no light itself. */
function beam(): THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial> {
  const [near, far, length] = [0.74, 2.9, 4.4];
  const geometry = new THREE.CylinderGeometry(near, far, length, 72, 1, true).translate(0, -length / 2, 0);
  const material = new THREE.ShaderMaterial({
    uniforms: { uStrength: { value: 0 }, uTime: { value: 0 }, uColor: { value: new THREE.Color(COLORS.lamp) } },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vView;
      varying vec3 vWorld;
      void main() {
        vUv = uv;
        vec4 view = modelViewMatrix * vec4(position, 1.0);
        vNormalView = normalMatrix * normal;
        vView = -view.xyz;
        vWorld = (modelMatrix * vec4(position, 1.0)).xyz;
        gl_Position = projectionMatrix * view;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uStrength;
      uniform float uTime;
      uniform vec3 uColor;
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vView;
      varying vec3 vWorld;
      void main() {
        float edge = pow(abs(dot(normalize(vNormalView), normalize(vView))), 2.6);
        float along = pow(vUv.y, 1.9) * smoothstep(1.0, 0.94, vUv.y);
        float drift = 0.82 + 0.18 * sin(vWorld.x * 1.7 + uTime * 0.21) * sin(vWorld.y * 2.3 - uTime * 0.17 + vWorld.z);
        gl_FragColor = vec4(uColor * edge * along * drift * uStrength * 0.2, 1.0);
        #include <colorspace_fragment>
      }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.renderOrder = 2;
  return mesh;
}
