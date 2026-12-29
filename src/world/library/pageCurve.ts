import { BOOK } from '../../config/scene';
import { clamp, lerp } from '../../utils/math';

/**
 * Cross-section of a page, from the binding (s = 0) to the fore-edge (s = 1).
 * Pages are inextensible: curves are integrated by arc length, so a page keeps
 * its width however it bends.
 */
export const SEGMENTS = 44;

/** Samples are denser near the binding, where curvature is highest. */
export const samples = Float32Array.from({ length: SEGMENTS + 1 }, (_, i) => (i / SEGMENTS) ** 1.7);

export interface Curve {
  /** Distance outward from the gutter. */
  x: Float32Array;
  /** Height above the inside of the cover. */
  z: Float32Array;
  /** Tangent angle at each sample. */
  angle: Float32Array;
}

export const makeCurve = (): Curve => ({
  x: new Float32Array(SEGMENTS + 1),
  z: new Float32Array(SEGMENTS + 1),
  angle: new Float32Array(SEGMENTS + 1),
});

/**
 * Top of a page stack of the given height. `openness` 0 is a closed, flat
 * block; 1 is an open book whose pages dive into the binding.
 */
export function stackCurve(out: Curve, height: number, openness: number): void {
  const { gutterCurve: k, pageWidth, gutterDepth } = BOOK;
  const floor = Math.min(gutterDepth, height);
  const swell = 0.035 * openness;
  const zAt = (x: number): number =>
    lerp(height, floor + (height - floor) * (1 - Math.exp(-x / k)), openness) + swell * Math.sin(Math.PI * clamp(x / pageWidth));
  const slope = (x: number): number =>
    (openness * (height - floor) * Math.exp(-x / k)) / k + (swell * Math.PI * Math.cos(Math.PI * clamp(x / pageWidth))) / pageWidth;

  let x = 0;
  for (let i = 0; i <= SEGMENTS; i++) {
    if (i > 0) x += (samples[i] - samples[i - 1]) * pageWidth * Math.cos(out.angle[i - 1]);
    out.x[i] = x;
    out.z[i] = zAt(x);
    out.angle[i] = Math.atan(slope(x));
  }
}

/**
 * A page in mid-turn, t = 0 lying on the right stack and t = 1 on the left.
 * The free edge leads while lifting and trails while falling, which gives the
 * characteristic S-curl. `x` is signed: positive right, negative left.
 */
export function turningCurve(out: Curve, right: Curve, left: Curve, t: number, twist: number): void {
  const wave = Math.sin(2 * Math.PI * t);
  const lift = Math.sin(Math.PI * t);
  let x = 0;
  let z = lerp(right.z[0], left.z[0], t);
  for (let i = 0; i <= SEGMENTS; i++) {
    const s = samples[i];
    if (i > 0) {
      const ds = (s - samples[i - 1]) * BOOK.pageWidth;
      x += ds * Math.cos(out.angle[i - 1]);
      z += ds * Math.sin(out.angle[i - 1]);
    }
    const local = clamp(t + (0.16 * (s - 0.35) + twist * s) * wave);
    out.angle[i] = lerp(right.angle[i], Math.PI - left.angle[i], local) + 0.22 * lift * Math.sin(Math.PI * s) * (0.5 - t);
    out.x[i] = x;
    out.z[i] = z;
  }
}
