import * as THREE from 'three';
import { BOOK, REFLECTED } from '../../config/scene';
import type { Book } from '../../data/types';
import { lerp, seeded } from '../../utils/math';
import { print } from '../reading/print';
import { receiveReadingLight, type ShaderPatch } from '../reading/readingLight';
import type { CoverMaps } from '../textures/bindings';
import { makeCanvas, toTexture } from '../textures/canvas';
import { cordsOf, paintCover, paintEndpaper, paintSpine } from '../textures/coverPainter';
import { paintBlankPaper } from '../textures/pagePainter';
import { slabGeometry, spineGeometry } from './geometry';
import { PageStack, TurningPage } from './PageBlock';
import { SEGMENTS, samples } from './pageCurve';

let edgeTexture: THREE.Texture | undefined;

/** The edges of several hundred sheets, bound in gatherings and browned by handling. */
function pageEdges(): THREE.Texture {
  if (edgeTexture) return edgeTexture;
  const [w, h] = [128, 512];
  const { canvas, ctx } = makeCanvas(w, h);
  const random = seeded(19);
  ctx.fillStyle = '#cdbc99';
  ctx.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y++) {
    const gathering = y % 29 < 2;
    ctx.fillStyle = random() < 0.5 ? `rgba(84,56,28,${0.08 + random() * 0.22 + (gathering ? 0.24 : 0)})` : `rgba(255,244,216,${random() * 0.28})`;
    ctx.fillRect(0, y, w, 1);
    if (random() < 0.3) {
      ctx.fillStyle = `rgba(70,44,20,${random() * 0.3})`;
      ctx.fillRect(random() * w, y, 10 + random() * 60, 1);
    }
  }
  edgeTexture = toTexture(canvas);
  edgeTexture.wrapS = edgeTexture.wrapT = THREE.RepeatWrapping;
  return edgeTexture;
}

/**
 * Shown wherever nothing is printed. Pages always carry a texture, because
 * gaining one later would mean compiling a new shader in mid-animation.
 */
export const blankPaper = toTexture(paintBlankPaper(4));

const pageMaterial = (side: THREE.Side = THREE.FrontSide): THREE.MeshStandardMaterial =>
  receiveReadingLight(new THREE.MeshStandardMaterial({ map: blankPaper, roughness: 0.92, metalness: 0, side, envMapIntensity: 0.6 }), print);

/**
 * A hardcover book that can physically open.
 *
 * Local frame: the hinge of the back board is the origin, x runs across the
 * cover, y up the page, z through the thickness towards the front cover.
 * Standing in the row the spine faces the visitor; lying down the front faces up.
 */
export class BookModel {
  readonly group = new THREE.Group();
  readonly pages = {
    left: pageMaterial(),
    right: pageMaterial(),
    turnFront: pageMaterial(),
    turnBack: pageMaterial(THREE.BackSide),
  };
  /** 0 in the row, 1 slid fully out of it, and how fast that is changing. */
  pull = 0;
  pullSpeed = 0;

  private readonly spinePivot = new THREE.Group();
  private readonly coverPivot = new THREE.Group();
  private readonly gutter = new THREE.Group();
  private readonly right: PageStack;
  private readonly left: PageStack;
  private readonly turning: TurningPage;
  private readonly spineMesh: THREE.Mesh;
  private readonly spineLength: number;
  private readonly materials: THREE.MeshStandardMaterial[] = [];
  private readonly geometries: THREE.BufferGeometry[] = [];

  /** Shade that gathers between standing books and at their feet. */
  private readonly shade = {
    uStanding: { value: 1 },
    uRowOrigin: { value: new THREE.Vector3() },
    uRowAxis: { value: new THREE.Vector3(1, 0, 0) },
    uNeighbour: { value: 1 },
  };

  /** 0 closed, 1 fully open. */
  private openness = 0;
  /** Share of the pages lying on the left. */
  private fraction = 0;
  private turnProgress: number | null = null;

  constructor(readonly data: Book, readonly index: number) {
    const { boardWidth, boardHeight, board, spineBulge } = BOOK;
    this.spineLength = data.thickness + board;

    const cloth = this.surface({ color: data.cover.cloth, roughness: data.cover.binding === 'leather' ? 0.55 : 0.85 });
    const front = this.printed(paintCover(data));
    const spineFace = this.printed(paintSpine(data, this.spineLength / boardHeight));
    const endpaper = this.surface({ map: paintEndpaper(data), roughness: 0.62 });

    const boardGeometry = this.keep(slabGeometry(boardWidth, boardHeight, board, 0.05, 0.014));
    const spineShape = this.keep(spineGeometry(this.spineLength, boardHeight, board, spineBulge, cordsOf(data)));

    const back = new THREE.Mesh(boardGeometry, [endpaper, cloth, cloth]);
    back.position.z = board / 2;
    this.spinePivot.position.z = board / 2;
    this.spineMesh = new THREE.Mesh(spineShape, [spineFace, cloth]);
    this.spinePivot.add(this.spineMesh, this.coverPivot);
    this.coverPivot.position.x = this.spineLength;
    const frontMesh = new THREE.Mesh(boardGeometry, [front, endpaper, cloth]);
    this.coverPivot.add(frontMesh);

    const edges = this.surface({ map: pageEdges(), roughness: 0.95, side: THREE.DoubleSide, envMapIntensity: 0.6 });
    this.right = new PageStack(1, this.pages.right, edges);
    this.left = new PageStack(-1, this.pages.left, edges);
    this.turning = new TurningPage(this.pages.turnFront, this.pages.turnBack);
    this.gutter.position.z = board;
    this.gutter.add(this.right.group, this.left.group, this.turning.group);

    this.group.add(back, this.spinePivot, this.gutter);
    for (const mesh of [back, this.spineMesh, frontMesh]) mesh.castShadow = mesh.receiveShadow = true;
    this.group.scale.setScalar(data.scale);
    this.group.traverse((object) => object.layers.enable(REFLECTED));
    this.pose();
  }

  get height(): number {
    return BOOK.boardHeight * this.data.scale;
  }

  /** Closed outer size in world units: across the cover, up the page, through the thickness. */
  get size(): THREE.Vector3 {
    const { scale, thickness } = this.data;
    return new THREE.Vector3(BOOK.boardWidth, BOOK.boardHeight, thickness + BOOK.board * 2).multiplyScalar(scale);
  }

  /** Tells the binding where it belongs in the row, so its neighbours can shade it. */
  setHome(origin: THREE.Vector3, axis: THREE.Vector3, hasNeighbour: boolean): void {
    this.shade.uRowOrigin.value.copy(origin);
    this.shade.uRowAxis.value.copy(axis);
    this.shade.uNeighbour.value = hasNeighbour ? 1 : 0.25;
  }

  /** 1 while the book stands in the row, 0 once it lies on the desk. */
  setStanding(value: number): void {
    this.shade.uStanding.value = value;
  }

  setOpenness(value: number): void {
    this.openness = value;
    this.pose();
  }

  setFraction(value: number): void {
    this.fraction = value;
    this.pose();
  }

  /** Null hides the turning page. 0 rests on the right stack, 1 on the left. */
  setTurn(progress: number | null): void {
    this.turnProgress = progress;
    this.pose();
  }

  /** Local-space point on the printed surface, with u and v in 0..1 from the top left. */
  pagePoint(side: 'left' | 'right', u: number, v: number, out: THREE.Vector3): THREE.Vector3 {
    const stack = side === 'left' ? this.left : this.right;
    const s = side === 'left' ? 1 - u : u;
    let i = 0;
    while (i < SEGMENTS - 1 && samples[i + 1] < s) i++;
    const t = (s - samples[i]) / (samples[i + 1] - samples[i]);
    return out.set(
      this.gutter.position.x + lerp(stack.curve.x[i], stack.curve.x[i + 1], t) * stack.side,
      (0.5 - v) * BOOK.pageHeight,
      BOOK.board + lerp(stack.curve.z[i], stack.curve.z[i + 1], t),
    );
  }

  /** x of the binding in the open position, used to centre the spread. */
  get openGutterX(): number {
    return (-this.spineLength / 2) * this.data.scale;
  }

  private pose(): void {
    const { openness: o } = this;
    // The cover swings first; the spine rolls flat underneath as it goes.
    const spineAngle = Math.PI / 2 + (Math.PI / 2) * lerp(o * o, o, 0.25);
    this.spinePivot.rotation.y = -spineAngle;
    // Flatten only the spine itself: scaling its pivot would shear the cover.
    this.spineMesh.scale.z = lerp(1, 0.2, o);
    this.coverPivot.rotation.y = -(Math.PI * o - spineAngle);
    this.gutter.position.x = lerp(0.015, -this.spineLength / 2, o);

    const thickness = this.data.thickness;
    this.right.update(Math.max(0.012, thickness * (1 - this.fraction)), o);
    this.left.group.visible = this.fraction > 0.001 && o > 0.9;
    this.left.update(Math.max(0.012, thickness * this.fraction), o);

    this.turning.group.visible = this.turnProgress !== null;
    if (this.turnProgress !== null) this.turning.update(this.right.curve, this.left.curve, this.turnProgress);
  }

  private surface(options: THREE.MeshStandardMaterialParameters): THREE.MeshStandardMaterial {
    const material = receiveReadingLight(new THREE.MeshStandardMaterial(options), this.rowShade());
    this.materials.push(material);
    return material;
  }

  private printed(maps: CoverMaps): THREE.MeshStandardMaterial {
    return this.surface({
      map: maps.map,
      roughnessMap: maps.surface,
      metalnessMap: maps.surface,
      normalMap: maps.normal,
      roughness: 1,
      metalness: 1,
      envMapIntensity: 1.25,
    });
  }

  private rowShade(): ShaderPatch {
    return {
      key: 'row-shade',
      apply: (shader) => {
        Object.assign(shader.uniforms, this.shade);
        shader.fragmentShader = shader.fragmentShader
          .replace(
            'uniform float uSpotStrength;',
            `uniform float uSpotStrength;
            uniform float uStanding;
            uniform float uNeighbour;
            uniform vec3 uRowOrigin;
            uniform vec3 uRowAxis;`,
          )
          .replace(
            '#include <aomap_fragment>',
            `#include <aomap_fragment>
            {
              float foot = mix(0.4, 1.0, smoothstep(0.0, 1.0, vSpotWorld.y));
              float inward = dot(vSpotWorld - uRowOrigin, uRowAxis);
              float between = 1.0 - 0.66 * uNeighbour * smoothstep(0.1, 1.9, inward);
              float open = mix(1.0, foot * between, uStanding);
              reflectedLight.indirectDiffuse *= open;
              reflectedLight.indirectSpecular *= open;
              reflectedLight.directDiffuse *= mix(1.0, open, 0.4);
            }`,
          );
      },
    };
  }

  private keep<T extends THREE.BufferGeometry>(geometry: T): T {
    this.geometries.push(geometry);
    return geometry;
  }

  dispose(): void {
    this.geometries.forEach((g) => g.dispose());
    this.right.dispose();
    this.left.dispose();
    this.turning.dispose();
    for (const material of [...this.materials, ...Object.values(this.pages)]) {
      for (const texture of [material.map, material.roughnessMap, material.normalMap]) if (texture !== edgeTexture && texture !== blankPaper) texture?.dispose();
      material.dispose();
    }
  }
}
