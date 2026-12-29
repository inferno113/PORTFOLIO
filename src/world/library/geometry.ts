import * as THREE from 'three';

/**
 * Extruded slab with bevelled edges and UVs mapped 0..1 across its face.
 * Material groups: 0 = +z face, 1 = -z face, 2 = edges.
 */
export function slabGeometry(
  width: number,
  height: number,
  depth: number,
  outerRadius: number,
  bevel: number,
): THREE.BufferGeometry {
  const w = width;
  const h = height / 2;
  const r = outerRadius;
  const b = bevel;
  const shape = new THREE.Shape();
  shape.moveTo(b, -h + b);
  shape.lineTo(w - r, -h + b);
  shape.quadraticCurveTo(w - b, -h + b, w - b, -h + r);
  shape.lineTo(w - b, h - r);
  shape.quadraticCurveTo(w - b, h - b, w - r, h - b);
  shape.lineTo(b, h - b);
  shape.closePath();
  const extruded = new THREE.ExtrudeGeometry(shape, {
    depth: depth - 2 * b,
    bevelEnabled: true,
    bevelThickness: b,
    bevelSize: b,
    bevelSegments: 2,
    curveSegments: 5,
  });
  extruded.translate(0, 0, -(depth - 2 * b) / 2);

  // Re-sort triangles by facing so each side can take its own material.
  const source = extruded.index ? extruded.toNonIndexed() : extruded;
  const position = source.getAttribute('position');
  const normal = source.getAttribute('normal');
  const buckets: number[][] = [[], [], []];
  for (let i = 0; i < position.count; i += 3) {
    const nz = (normal.getZ(i) + normal.getZ(i + 1) + normal.getZ(i + 2)) / 3;
    buckets[nz > 0.9 ? 0 : nz < -0.9 ? 1 : 2].push(i, i + 1, i + 2);
  }
  const order = buckets.flat();
  const positions = new Float32Array(order.length * 3);
  const normals = new Float32Array(order.length * 3);
  const uvs = new Float32Array(order.length * 2);
  order.forEach((from, to) => {
    const x = position.getX(from);
    const y = position.getY(from);
    positions.set([x, y, position.getZ(from)], to * 3);
    normals.set([normal.getX(from), normal.getY(from), normal.getZ(from)], to * 3);
    uvs.set([x / width, y / height + 0.5], to * 2);
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  let start = 0;
  buckets.forEach((bucket, material) => {
    geometry.addGroup(start, bucket.length, material);
    start += bucket.length;
  });
  extruded.dispose();
  if (source !== extruded) source.dispose();
  return geometry;
}

/** Height and half-width of a raised cord under spine leather. */
const CORD = { rise: 0.03, half: 0.014 } as const;

/**
 * Rounded spine: an arc bulging towards +z. Outer face UVs run 0..1. `cords` are
 * the heights, 0 at the tail, of ridges running across it.
 */
export function spineGeometry(length: number, height: number, thickness: number, bulge: number, cords: readonly number[] = []): THREE.BufferGeometry {
  const steps = 14;
  const positions: number[] = [];
  const uvs: number[] = [];
  const index: number[] = [];
  // Even steps around the arc, so the shoulders stay smooth.
  const across = Array.from({ length: steps + 1 }, (_, i) => (1 - Math.cos((Math.PI * i) / steps)) / 2);
  const zAt = (u: number): number => bulge * Math.sin(Math.PI * u) ** 0.62;
  const ring = (offset: number): number => {
    const first = positions.length / 3;
    for (const u of across) {
      for (const v of [0, 1]) {
        positions.push(u * length, (v - 0.5) * height, zAt(u) + offset);
        uvs.push(u, v);
      }
    }
    return first;
  };
  const strip = (a: number, b: number, flip: boolean): void => {
    for (let i = 0; i < steps; i++) {
      const [p, q, r, s] = [a + i * 2, a + i * 2 + 2, b + i * 2, b + i * 2 + 2];
      if (flip) index.push(p, r, q, q, r, s);
      else index.push(p, q, r, q, s, r);
    }
  };
  // Outer face: a grid with extra rows wherever a cord lifts the leather.
  const rows = [0, 1, ...cords.flatMap((c) => [-1, -0.7, -0.35, 0, 0.35, 0.7, 1].map((k) => c + k * CORD.half))].sort((a, b) => a - b);
  const lift = (u: number, v: number): number =>
    cords.reduce((sum, c) => sum + CORD.rise * Math.cos((Math.PI / 2) * Math.min(1, Math.abs(v - c) / CORD.half)), 0) * Math.sin(Math.PI * u) ** 0.35;
  for (const v of rows) {
    for (const u of across) {
      positions.push(u * length, (v - 0.5) * height, zAt(u) + thickness / 2 + lift(u, v));
      uvs.push(u, v);
    }
  }
  for (let r = 0; r + 1 < rows.length; r++) {
    for (let i = 0; i < steps; i++) {
      const a = r * (steps + 1) + i;
      const b = a + steps + 1;
      index.push(a, a + 1, b, a + 1, b + 1, b);
    }
  }
  const outerCount = index.length;
  const inner = ring(-thickness / 2);
  strip(inner, inner + 1, true);
  // Head and tail caps use their own vertices so the edges stay crisp.
  const o2 = ring(thickness / 2);
  const i2 = ring(-thickness / 2);
  strip(o2 + 1, i2 + 1, false);
  strip(o2, i2, true);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(index);
  geometry.addGroup(0, outerCount, 0);
  geometry.addGroup(outerCount, index.length - outerCount, 1);
  geometry.computeVertexNormals();
  return geometry;
}
