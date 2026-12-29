import * as THREE from 'three';
import { BACKDROP, BOOK, CAMERA, LANDING, READING } from '../config/scene';
import { damp, lerp, smoothstep } from '../utils/math';

export interface Pose {
  position: THREE.Vector3;
  target: THREE.Vector3;
}

const HALF_TAN = Math.tan((CAMERA.fov * Math.PI) / 360);

/** Lean of the reading camera away from straight down, in radians. */
const READING_TILT = 0.36;

const probe = new THREE.PerspectiveCamera();

/** Camera poses for each part of the visit, fitted to the current viewport. */
export class CameraRig {
  readonly camera = new THREE.PerspectiveCamera(CAMERA.fov, 1, CAMERA.near, CAMERA.far);
  readonly position = new THREE.Vector3();
  readonly target = new THREE.Vector3();
  /** Strength of the slight drift that follows the cursor. */
  parallax = 1;
  private readonly pointer = new THREE.Vector2();
  private readonly drift = new THREE.Vector2();

  resize(width: number, height: number): void {
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
  }

  /** 0 for landscape, 1 for a phone held upright. */
  get narrow(): number {
    return 1 - smoothstep(0.65, 1.3, this.camera.aspect);
  }

  /** The x at which the first view ends on the right, at depth `z`. */
  rightEdge(z: number): number {
    const { position } = this.library(0);
    return position.x + (position.z - z) * HALF_TAN * this.camera.aspect;
  }

  /** Across the desk: lamp, books, photograph. On narrow screens it pans to the chosen book. */
  library(activeX: number): Pose {
    const n = this.narrow;
    const [eyeX, eyeY, eyeZ] = BACKDROP.eye;
    const width = lerp(LANDING.width, LANDING.phoneWidth, n);
    const distance = Math.max(eyeZ, width / (2 * HALF_TAN * this.camera.aspect));
    // A phone keeps the lamp, left of the first book, half out of frame and clear of the type.
    const x = lerp(eyeX, Math.max(activeX, -2.4), n);
    return {
      position: new THREE.Vector3(x, eyeY + (distance - eyeZ) * 0.06, distance),
      target: new THREE.Vector3(x, lerp(LANDING.lookAt, 1.9, n), 0),
    };
  }

  /** Leaning over the open book, close enough to read the whole spread or, on a phone, one page. */
  reading(scale: number, side: 'left' | 'right' | null): Pose {
    const { aspect } = this.camera;
    const tilt = lerp(READING_TILT, 0.17, this.narrow);
    // Small books are not approached any closer, which keeps the desk's gilt border below the header.
    const fit = side ? scale : Math.max(1, scale);
    const width = (side ? BOOK.pageWidth + 0.12 : BOOK.pageWidth * 2 + 0.5) * fit;
    const height = BOOK.boardHeight * Math.cos(tilt) * fit;
    const distance = Math.max(height / 0.8, width / (side ? 0.97 : 0.86) / aspect) / (2 * HALF_TAN);
    const x = READING.x + (side ? (side === 'left' ? -1 : 1) * (BOOK.pageWidth / 2) * scale : 0);
    const target = new THREE.Vector3(x, 0.25, READING.z + 0.06);
    return {
      position: target.clone().add(new THREE.Vector3(0, Math.cos(tilt), Math.sin(tilt)).multiplyScalar(distance)),
      target,
    };
  }

  set(pose: Pose): void {
    this.position.copy(pose.position);
    this.target.copy(pose.target);
  }

  setPointer(x: number, y: number): void {
    this.pointer.set(x, y);
  }

  update(dt: number): void {
    this.drift.lerp(this.pointer, damp(3, dt));
    this.camera.position.copy(this.position);
    this.camera.position.x += this.drift.x * 0.42 * this.parallax;
    this.camera.position.y += this.drift.y * 0.16 * this.parallax;
    this.camera.lookAt(this.target);
    this.camera.updateMatrixWorld();
  }

  /** How far the view points down at the desk: 0 level, 1 straight down. */
  get steepness(): number {
    return -this.camera.getWorldDirection(probe.position).y;
  }

  /** Where a world point falls on screen from a given pose, in 0..1 from the top left. */
  project(point: THREE.Vector3, pose: Pose): { x: number; y: number } {
    probe.projectionMatrix.copy(this.camera.projectionMatrix);
    probe.position.copy(pose.position);
    probe.lookAt(pose.target);
    probe.updateMatrixWorld();
    const p = point.clone().applyMatrix4(probe.matrixWorldInverse).applyMatrix4(probe.projectionMatrix);
    return { x: (p.x + 1) / 2, y: (1 - p.y) / 2 };
  }
}
