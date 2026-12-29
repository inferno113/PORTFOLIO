import * as THREE from 'three';
import { BOOK } from '../../config/scene';
import { lerp, smoothstep } from '../../utils/math';

const STEPS = 28;
/**
 * Light that, after the film response in look.ts, lands exactly on the paper
 * colour of the detail page (--paper), so the page can take over unseen.
 */
const PAPER_GLOW = new THREE.Color(3.478, 2.463, 1.092);
/** Clearance above the page beneath, against flicker. */
const LIFT = 0.012;

/** Where the page lies in the book: the binding edge, orientation and scale. */
export interface SheetOrigin {
  position: THREE.Vector3;
  quaternion: THREE.Quaternion;
  scale: number;
  side: 1 | -1;
  /** The page's resting cross-section, from the binding outwards. */
  rest: THREE.Vector3[];
}

/**
 * A single page that leaves the book, turns towards the visitor and grows
 * until its blank reverse fills the view. The detail page is then laid over it.
 */
export class FlipSheet {
  static readonly steps = STEPS;
  readonly group = new THREE.Group();
  private readonly geometry = new THREE.BufferGeometry();
  private readonly front: THREE.MeshStandardMaterial;
  private readonly back: THREE.MeshStandardMaterial;
  private origin: SheetOrigin | null = null;
  private readonly rotation = new THREE.Quaternion();
  private readonly end = new THREE.Vector3();
  private readonly axis = new THREE.Vector3(0, 1, 0);

  constructor(blank: THREE.Texture) {
    const options = { roughness: 0.95, envMapIntensity: 0.6, emissiveIntensity: 0 };
    this.front = new THREE.MeshStandardMaterial({ ...options, emissive: '#ffffff', side: THREE.FrontSide, map: blank, emissiveMap: blank });
    this.back = new THREE.MeshStandardMaterial({ ...options, emissive: PAPER_GLOW, side: THREE.BackSide, map: blank });
    const count = (STEPS + 1) * 2;
    this.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    this.geometry.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
    const index: number[] = [];
    for (let i = 0; i < STEPS; i++) index.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 2, i * 2 + 3, i * 2 + 1);
    this.geometry.setIndex(index);
    for (const material of [this.front, this.back]) {
      const mesh = new THREE.Mesh(this.geometry, material);
      mesh.frustumCulled = false;
      mesh.castShadow = true;
      this.group.add(mesh);
    }
    this.group.visible = false;
  }

  begin(origin: SheetOrigin, texture: THREE.Texture | null): void {
    this.origin = origin;
    this.front.map = this.front.emissiveMap = texture ?? this.back.map;
    const uv = this.geometry.getAttribute('uv') as THREE.BufferAttribute;
    // Vertices always run left to right, so the front face winds the same way.
    for (let i = 0; i <= STEPS; i++) {
      uv.setXY(i * 2, i / STEPS, 0);
      uv.setXY(i * 2 + 1, i / STEPS, 1);
    }
    uv.needsUpdate = true;
    this.group.visible = true;
  }

  finish(): void {
    this.group.visible = false;
    this.origin = null;
  }

  /** t = 0 lies in the book, t = 1 fills the camera's view with blank paper. */
  update(t: number, camera: THREE.PerspectiveCamera): void {
    if (!this.origin) return;
    const { position, quaternion, scale, side } = this.origin;
    const flip = smoothstep(0, 0.8, t);
    const approach = smoothstep(0.22, 1, t) ** 1.35;

    const distance = 2.2;
    const viewHeight = 2 * distance * Math.tan((camera.fov * Math.PI) / 360);
    const cover = Math.max((viewHeight * 1.25) / BOOK.pageHeight, (viewHeight * camera.aspect * 1.25) / BOOK.pageWidth);
    // After the turn the page extends to the other side of its binding edge.
    this.end.set((side * BOOK.pageWidth * cover) / 2, 0, -distance).applyQuaternion(camera.quaternion).add(camera.position);

    this.group.position.lerpVectors(position, this.end, approach);
    this.group.position.y += Math.sin(Math.PI * t) * 0.5;
    this.group.scale.setScalar(lerp(scale, cover, approach));
    this.group.quaternion
      .slerpQuaternions(quaternion, camera.quaternion, smoothstep(0, 0.7, t))
      .multiply(this.rotation.setFromAxisAngle(this.axis, -side * Math.PI * flip));

    this.bend(0.72 * Math.sin(Math.PI * flip), side, smoothstep(0, 0.3, t));
    const glow = smoothstep(0.3, 0.92, t);
    for (const material of [this.front, this.back]) {
      material.emissiveIntensity = glow;
      material.color.setScalar(0.8 * (1 - glow));
    }
  }

  /** The free edge trails behind the binding edge as the page swings. */
  private bend(amount: number, side: 1 | -1, free: number): void {
    const rest = this.origin?.rest ?? [];
    const position = this.geometry.getAttribute('position') as THREE.BufferAttribute;
    const ds = BOOK.pageWidth / STEPS;
    let x = 0;
    let z = 0;
    for (let i = 0; i <= STEPS; i++) {
      const column = side === 1 ? i : STEPS - i;
      const px = lerp(rest[i].x, x * side, free);
      const pz = lerp(rest[i].z, z, free) + LIFT;
      position.setXYZ(column * 2, px, -BOOK.pageHeight / 2, pz);
      position.setXYZ(column * 2 + 1, px, BOOK.pageHeight / 2, pz);
      const angle = -amount * (i / STEPS);
      x += ds * Math.cos(angle);
      z += ds * Math.sin(angle);
    }
    position.needsUpdate = true;
    this.geometry.computeVertexNormals();
  }
}
