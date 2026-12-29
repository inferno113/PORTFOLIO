import * as THREE from 'three';
import { BOOK } from '../../config/scene';
import { makeCurve, samples, SEGMENTS, stackCurve, turningCurve, type Curve } from './pageCurve';

const COLUMNS = SEGMENTS + 1;
const HALF = BOOK.pageHeight / 2;

/**
 * One side's stack of pages: a printed top sheet over a solid block whose
 * sides show the page edges. Rebuilt whenever the book opens or a page moves.
 */
export class PageStack {
  readonly group = new THREE.Group();
  readonly curve: Curve = makeCurve();
  private readonly top: THREE.BufferGeometry;
  private readonly sides: THREE.BufferGeometry;

  constructor(readonly side: 1 | -1, topMaterial: THREE.Material, edgeMaterial: THREE.Material) {
    this.top = sheetGeometry(side);
    this.sides = new THREE.BufferGeometry();
    // Fore-edge (4 vertices) followed by head and tail strips.
    const count = 4 + COLUMNS * 4;
    this.sides.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    this.sides.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
    const index: number[] = [0, 1, 2, 1, 3, 2];
    for (const base of [4, 4 + COLUMNS * 2]) {
      for (let i = 0; i < SEGMENTS; i++) index.push(base + i * 2, base + i * 2 + 1, base + i * 2 + 2, base + i * 2 + 1, base + i * 2 + 3, base + i * 2 + 2);
    }
    this.sides.setIndex(index);

    const topMesh = new THREE.Mesh(this.top, topMaterial);
    const sideMesh = new THREE.Mesh(this.sides, edgeMaterial);
    for (const mesh of [topMesh, sideMesh]) {
      mesh.receiveShadow = true;
      mesh.castShadow = true;
      mesh.frustumCulled = false;
      this.group.add(mesh);
    }
  }

  update(height: number, openness: number): void {
    stackCurve(this.curve, height, openness);
    writeSheet(this.top, this.curve, null, this.side);

    const position = this.sides.getAttribute('position') as THREE.BufferAttribute;
    const uv = this.sides.getAttribute('uv') as THREE.BufferAttribute;
    const { x, z } = this.curve;
    const edge = x[SEGMENTS] * this.side;
    const tall = z[SEGMENTS];
    [[-HALF, 0], [HALF, 0], [-HALF, tall], [HALF, tall]].forEach(([y, h], i) => {
      position.setXYZ(i, edge, y, h);
      uv.setXY(i, i % 2, h * 2.2);
    });
    [HALF, -HALF].forEach((y, which) => {
      const base = 4 + which * COLUMNS * 2;
      for (let i = 0; i < COLUMNS; i++) {
        position.setXYZ(base + i * 2, x[i] * this.side, y, 0);
        position.setXYZ(base + i * 2 + 1, x[i] * this.side, y, z[i]);
        uv.setXY(base + i * 2, samples[i], 0);
        uv.setXY(base + i * 2 + 1, samples[i], z[i] * 2.2);
      }
    });
    position.needsUpdate = uv.needsUpdate = true;
    this.sides.computeVertexNormals();
  }

  dispose(): void {
    this.top.dispose();
    this.sides.dispose();
  }
}

/** The page being turned. Front and back share vertices but not UVs. */
export class TurningPage {
  readonly group = new THREE.Group();
  private readonly front: THREE.BufferGeometry;
  private readonly back: THREE.BufferGeometry;
  private readonly bottom: Curve = makeCurve();
  private readonly topEdge: Curve = makeCurve();

  constructor(frontMaterial: THREE.Material, backMaterial: THREE.Material) {
    this.front = sheetGeometry(1);
    this.back = new THREE.BufferGeometry();
    this.back.setAttribute('position', this.front.getAttribute('position'));
    this.back.setAttribute('normal', this.front.getAttribute('normal'));
    this.back.setIndex(this.front.getIndex());
    const uv = new Float32Array(COLUMNS * 4);
    for (let i = 0; i < COLUMNS; i++) uv.set([1 - samples[i], 0, 1 - samples[i], 1], i * 4);
    this.back.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    for (const [geometry, material] of [[this.front, frontMaterial], [this.back, backMaterial]] as const) {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      this.group.add(mesh);
    }
    this.group.visible = false;
  }

  update(right: Curve, left: Curve, t: number): void {
    // The lower corner leads slightly, as if lifted by hand.
    turningCurve(this.bottom, right, left, t, 0.05);
    turningCurve(this.topEdge, right, left, t, -0.03);
    writeSheet(this.front, this.bottom, this.topEdge, 1, 0.006);
  }

  dispose(): void {
    this.front.dispose();
    this.back.dispose();
  }
}

/** Two rows of vertices, tail and head, following a page curve. */
function sheetGeometry(side: 1 | -1): THREE.BufferGeometry {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(COLUMNS * 6), 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(COLUMNS * 6), 3));
  const uv = new Float32Array(COLUMNS * 4);
  const index: number[] = [];
  for (let i = 0; i < COLUMNS; i++) {
    const u = side === 1 ? samples[i] : 1 - samples[i];
    uv.set([u, 0, u, 1], i * 4);
    if (i === SEGMENTS) break;
    const a = i * 2;
    if (side === 1) index.push(a, a + 2, a + 1, a + 2, a + 3, a + 1);
    else index.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
  }
  geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geometry.setIndex(index);
  return geometry;
}

function writeSheet(geometry: THREE.BufferGeometry, tail: Curve, head: Curve | null, side: 1 | -1, lift = 0): void {
  const position = geometry.getAttribute('position') as THREE.BufferAttribute;
  const upper = head ?? tail;
  for (let i = 0; i < COLUMNS; i++) {
    position.setXYZ(i * 2, tail.x[i] * side, -HALF, tail.z[i] + lift);
    position.setXYZ(i * 2 + 1, upper.x[i] * side, HALF, upper.z[i] + lift);
  }
  position.needsUpdate = true;
  geometry.computeVertexNormals();
}
