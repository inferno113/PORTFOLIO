import * as THREE from 'three';
import { PORTRAIT, REFLECTED } from '../../config/scene';
import { profile } from '../../data/profile';
import { seeded } from '../../utils/math';
import { bindingTile, reliefMap } from '../textures/bindings';
import { FONT, makeCanvas, toTexture, type Ctx } from '../textures/canvas';

/** A link written on the card, with its corners in world space so a real one can be laid over it. */
export interface NoteLink {
  label: string;
  url: string;
  corners: THREE.Vector3[];
}

/**
 * The visitor's first glimpse of a face: a framed photograph with a pen holder
 * beside it and a card saying where else to look.
 */
export class Portrait {
  readonly group = new THREE.Group();
  readonly links: NoteLink[] = [];
  private readonly brass = new THREE.MeshStandardMaterial({ color: '#b08f48', metalness: 1, roughness: 0.3, envMapIntensity: 1.6 });

  constructor(photo: HTMLImageElement | null, wood: HTMLImageElement | null) {
    this.group.add(this.frame(photo, wood), this.cup(), this.note());
    this.group.traverse((object) => {
      object.layers.enable(REFLECTED);
      if (object instanceof THREE.Mesh) object.castShadow = object.receiveShadow = true;
    });
    this.group.updateMatrixWorld(true);
    this.traceLinks();
  }

  private frame(photo: HTMLImageElement | null, wood: HTMLImageElement | null): THREE.Group {
    const { x, z, width, height, turn, lean } = PORTRAIT.frame;
    const grain = wood ? toTexture(copy(wood)) : null;
    if (grain) grain.wrapS = grain.wrapT = THREE.RepeatWrapping;
    const walnut = new THREE.MeshStandardMaterial({ map: grain, color: grain ? '#d8c6b4' : '#3a2014', roughness: 0.36, envMapIntensity: 1.2 });

    const standing = new THREE.Group();
    const outer = new THREE.Mesh(moulding(width, height, OUTER), walnut);
    const bead = new THREE.Mesh(moulding(width, height, BEAD), this.brass);
    const opening = OUTER[OUTER.length - 1][0] + 0.05;
    const [w, h] = [width - opening * 2, height - opening * 2];
    // Behind glass: a clear coat catches the room without hiding the face.
    const print = new THREE.MeshPhysicalMaterial({ map: toTexture(paintMount(photo, w, h)), roughness: 0.7, clearcoat: 1, clearcoatRoughness: 0.05 });
    const picture = new THREE.Mesh(new THREE.PlaneGeometry(w, h), print);
    picture.position.z = 0.035;
    const back = new THREE.Mesh(new THREE.BoxGeometry(width - 0.12, height - 0.12, 0.05), new THREE.MeshStandardMaterial({ color: '#1a100b', roughness: 0.9 }));
    back.position.z = -0.02;
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.7, height * 0.7, 0.05), back.material);
    strut.position.set(0, -height * 0.17, -height * 0.16);
    strut.rotation.x = 0.42;
    standing.add(outer, bead, picture, back, strut);
    standing.position.y = height / 2;

    const group = new THREE.Group();
    group.add(standing);
    group.position.set(x, 0, z);
    group.rotation.set(-lean, turn, 0, 'YXZ');
    return group;
  }

  /** Leather-wrapped brass cup with what an engineer actually writes with. */
  private cup(): THREE.Group {
    const { x, z, radius: r, height: h } = PORTRAIT.cup;
    const lathe = (points: [number, number][], material: THREE.Material): THREE.Mesh => new THREE.Mesh(new THREE.LatheGeometry(points.map(([a, b]) => new THREE.Vector2(a, b)), 56), material);
    const tile = bindingTile('leather').getContext('2d');
    const normalMap = tile ? reliefMap(tile, 1.6, true) : null;
    normalMap?.repeat.set(1.6, 0.8);
    const leather = new THREE.MeshStandardMaterial({ color: '#26382c', roughness: 0.62, normalMap, envMapIntensity: 1.1 });
    const group = new THREE.Group();
    group.add(
      lathe([[0, 0], [r + 0.02, 0], [r + 0.035, 0.03], [r + 0.03, 0.09], [r, 0.11]], this.brass),
      lathe([[r, 0.11], [r + 0.008, 0.14], [r + 0.008, h - 0.13], [r, h - 0.1]], leather),
      lathe([[r, h - 0.1], [r + 0.03, h - 0.08], [r + 0.035, h - 0.02], [r + 0.01, h], [r - 0.04, h - 0.01], [r - 0.045, 0.06], [0, 0.05]], this.brass),
    );
    const stick = (parts: THREE.Object3D[], at: number, tilt: number, length: number): void => {
      const holder = new THREE.Group();
      holder.add(...parts);
      // Stands on the bottom of the cup and rests against its rim.
      holder.position.set(Math.cos(at) * r * -0.45 * tilt * 4, 0.06, Math.sin(at) * r * -0.45 * tilt * 4);
      holder.rotation.set(Math.sin(at) * tilt, length, -Math.cos(at) * tilt, 'XZY');
      group.add(holder);
    };
    stick(pencil('#8c2f1f', 1.95), 0.5, 0.2, 0.3);
    stick(pencil('#c9973a', 1.75), 2.5, 0.22, 1.1);
    stick(pencil('#23446e', 1.6), 4.2, 0.17, 0.7);
    stick(this.marker(1.72), 5.6, 0.19, 0);
    group.position.set(x, 0, z);
    return group;
  }

  private marker(length: number): THREE.Object3D[] {
    const resin = new THREE.MeshPhysicalMaterial({ color: '#0f0b0a', roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 1.5 });
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.066, length - 0.13, 8, 24).translate(0, length / 2, 0), resin);
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.03, 24).translate(0, length * 0.62, 0), this.brass);
    const clip = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.5, 0.016).translate(0, length * 0.78, 0.078), this.brass);
    return [body, ring, clip];
  }

  private note(): THREE.Group {
    const { x, z, width, height, turn, lean } = PORTRAIT.note;
    const card = new THREE.Mesh(
      new THREE.BoxGeometry(width, height, 0.02),
      new THREE.MeshStandardMaterial({ map: toTexture(paintNote()), roughness: 0.92, envMapIntensity: 0.7 }),
    );
    card.position.y = height / 2;
    const group = new THREE.Group();
    group.name = 'note';
    group.add(card);
    group.position.set(x, 0.004, z);
    group.rotation.set(-lean, turn, 0, 'YXZ');
    return group;
  }

  private traceLinks(): void {
    const { width, height } = PORTRAIT.note;
    const card = this.group.getObjectByName('note')?.children[0];
    if (!card) return;
    profile.note.links.forEach(({ label, url }, i) => {
      const [left, top, right, bottom] = noteRow(i);
      const corners = [[left, top], [right, top], [left, bottom], [right, bottom]].map(([px, py]) =>
        card.localToWorld(new THREE.Vector3((px / NOTE.w - 0.5) * width, (0.5 - py / NOTE.h) * height, 0.012)),
      );
      this.links.push({ label, url, corners });
    });
  }
}

const copy = (image: HTMLImageElement): HTMLCanvasElement => {
  const { canvas, ctx } = makeCanvas(image.width, image.height);
  ctx.drawImage(image, 0, 0);
  return canvas;
};

// ----------------------------------------------------------------- geometry

/** Cross-sections of the frame, from its outside edge inwards: [distance in, height]. */
const OUTER: [number, number][] = [[0, -0.05], [0, 0.09], [0.012, 0.125], [0.05, 0.155], [0.1, 0.15], [0.135, 0.115], [0.165, 0.105]];
const BEAD: [number, number][] = [[0.165, 0.105], [0.172, 0.128], [0.19, 0.135], [0.208, 0.122], [0.216, 0.09], [0.218, 0.03]];

/** Four mitred lengths of a picture-frame moulding. */
function moulding(width: number, height: number, profile: [number, number][]): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const index: number[] = [];
  const corner = (k: number, inset: number): [number, number] => {
    const [x, y] = [width / 2 - inset, height / 2 - inset];
    return [[-x, -y], [x, -y], [x, y], [-x, y]][k % 4] as [number, number];
  };
  for (let side = 0; side < 4; side++) {
    const first = positions.length / 3;
    const length = side % 2 ? height : width;
    profile.forEach(([inset, z], i) => {
      for (const end of [0, 1]) {
        positions.push(...corner(side + end, inset), z);
        // Grain runs along each length of wood.
        uvs.push(0.31 + i * 0.012 + side * 0.17, ((end ? length - inset : inset) + side * 3) / 7);
      }
      if (i === 0) return;
      const a = first + (i - 1) * 2;
      index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    });
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

/** Sharpened, point up. */
function pencil(color: string, length: number): THREE.Object3D[] {
  const paint = new THREE.MeshStandardMaterial({ color, roughness: 0.38, flatShading: true });
  const cedar = new THREE.MeshStandardMaterial({ color: '#b98a57', roughness: 0.8 });
  const lead = new THREE.MeshStandardMaterial({ color: '#17171a', roughness: 0.4 });
  return [
    new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, length - 0.2, 6).translate(0, (length - 0.2) / 2, 0), paint),
    new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.05, 0.15, 14).translate(0, length - 0.125, 0), cedar),
    new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.06, 10).translate(0, length - 0.02, 0), lead),
  ];
}

// ------------------------------------------------------------------- artwork

/** The photograph in its ivory mount. */
function paintMount(photo: HTMLImageElement | null, width: number, height: number): HTMLCanvasElement {
  const w = 900;
  const h = Math.round((w * height) / width);
  const { canvas, ctx } = makeCanvas(w, h);
  ctx.fillStyle = '#e4d8bf';
  ctx.fillRect(0, 0, w, h);
  speckle(ctx, 9000, 0.05);
  const [x, y, pw] = [84, 84, w - 168];
  const ph = h - y - 168;

  // Bevelled edge of the mount: shadow above, light below.
  ctx.fillStyle = '#8f8064';
  ctx.fillRect(x - 7, y - 7, pw + 14, ph + 14);
  ctx.fillStyle = '#fbf5e6';
  ctx.beginPath();
  ctx.moveTo(x - 7, y + ph + 7);
  ctx.lineTo(x + pw + 7, y + ph + 7);
  ctx.lineTo(x + pw + 7, y - 7);
  ctx.lineTo(x + pw, y);
  ctx.lineTo(x + pw, y + ph);
  ctx.lineTo(x, y + ph);
  ctx.fill();

  if (photo) {
    // Fill the opening; when cropping height, favour the upper part, where faces are.
    const scale = Math.max(pw / photo.width, ph / photo.height);
    const [sw, sh] = [pw / scale, ph / scale];
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(photo, (photo.width - sw) / 2, (photo.height - sh) * 0.3, sw, sh, x, y, pw, ph);
  } else {
    ctx.fillStyle = '#4a3b2e';
    ctx.fillRect(x, y, pw, ph);
  }
  const inner = ctx.createLinearGradient(0, y, 0, y + 26);
  inner.addColorStop(0, 'rgba(0,0,0,0.38)');
  inner.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = inner;
  ctx.fillRect(x, y, pw, 26);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#33251a';
  ctx.font = `600 66px ${FONT.serif}`;
  ctx.fillText(profile.name, w / 2, h - 76);
  ctx.fillStyle = '#7a3320';
  ctx.font = `500 25px ${FONT.mono}`;
  ctx.fillText('software engineer', w / 2, h - 34);
  return canvas;
}

const NOTE = { w: 820, h: 540 } as const;

/** Rectangle of one line on the card, in its own pixels: left, top, right, bottom. */
const noteRow = (i: number): [number, number, number, number] => [26, 160 + i * 176, NOTE.w - 26, 160 + i * 176 + 150];

/** GitHub's mark (Octicons, MIT) on a 16 unit grid. */
const GITHUB =
  'M8 0c4.42 0 8 3.58 8 8a8.013 8.013 0 0 1-5.45 7.59c-.4.08-.55-.17-.55-.38 0-.27.01-1.13.01-2.2 0-.75-.25-1.23-.54-1.48 1.78-.2 3.65-.88 3.65-3.95 0-.88-.31-1.59-.82-2.15.08-.2.36-1.02-.08-2.12 0 0-.67-.22-2.2.82-.64-.18-1.32-.27-2-.27-.68 0-1.36.09-2 .27-1.53-1.03-2.2-.82-2.2-.82-.44 1.1-.16 1.92-.08 2.12-.51.56-.82 1.28-.82 2.15 0 3.06 1.86 3.75 3.64 3.95-.23.2-.44.55-.51 1.07-.46.21-1.61.55-2.33-.66-.15-.24-.6-.83-1.23-.82-.67.01-.27.38.01.53.34.19.73.9.82 1.13.16.45.68 1.31 2.69.94 0 .67.01 1.3.01 1.49 0 .21-.15.45-.55.38A7.995 7.995 0 0 1 0 8c0-4.42 3.58-8 8-8Z';

/** An index card on engineers' graph paper. */
function paintNote(): HTMLCanvasElement {
  const { w, h } = NOTE;
  const { canvas, ctx } = makeCanvas(w, h);
  ctx.fillStyle = '#e9dcc0';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(70,104,130,0.17)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let x = 0; x <= w; x += 34) ctx.rect(x, -2, 0, h + 4);
  for (let y = 0; y <= h; y += 34) ctx.rect(-2, y, w + 4, 0);
  ctx.stroke();
  speckle(ctx, 5000, 0.05);

  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#8a3a22';
  ctx.font = `500 58px ${FONT.mono}`;
  ctx.fillText(profile.note.heading, 48, 88);

  const ink = '#1c1410';
  profile.note.links.forEach(({ icon, text }, i) => {
    const [left, top, right, bottom] = noteRow(i);
    const middle = (top + bottom) / 2;
    ctx.fillStyle = ink;
    ctx.save();
    ctx.translate(left + 22, middle - 48);
    if (icon === 'github') {
      ctx.scale(6, 6);
      ctx.fill(new Path2D(GITHUB));
    } else {
      ctx.beginPath();
      ctx.roundRect(0, 0, 96, 96, 13);
      ctx.fill();
      ctx.fillStyle = '#e9dcc0';
      ctx.font = `600 70px ${FONT.sans}`;
      ctx.fillText('in', 19, 52);
    }
    ctx.restore();
    let size = 84;
    do ctx.font = `600 ${size}px ${FONT.sans}`;
    while (ctx.measureText(text).width > right - left - 232 && --size > 24);
    ctx.fillText(text, left + 144, middle + 2);
    ctx.font = `500 60px ${FONT.sans}`;
    ctx.textAlign = 'right';
    ctx.fillText('↗', right - 18, middle + 2);
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(138,58,34,0.55)';
    ctx.fillRect(left + 144, bottom - 14, right - left - 160, 4);
  });
  return canvas;
}

/** Fibres and flecks, so that card is not a flat colour. */
function speckle(ctx: Ctx, count: number, strength: number): void {
  const random = seeded(count);
  for (let i = 0; i < count; i++) {
    ctx.fillStyle = `rgba(${random() < 0.5 ? '80,56,30' : '255,250,235'},${random() * strength})`;
    ctx.fillRect(random() * ctx.canvas.width, random() * ctx.canvas.height, 1 + random() * 4, 1 + random() * 1.5);
  }
}
