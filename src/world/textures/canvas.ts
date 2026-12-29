import * as THREE from 'three';
import { seeded } from '../../utils/math';

export type Ctx = CanvasRenderingContext2D;

export const FONT = {
  serif: '"Cormorant Garamond", Georgia, serif',
  sans: '"DM Sans", system-ui, sans-serif',
  /** Lining figures: Cormorant's old-style 1 reads as a capital I. */
  figures: '"Instrument Serif", Georgia, serif',
  script: '"Pinyon Script", cursive',
  /** The editor's typeface, for small technical marks. */
  mono: '"JetBrains Mono", ui-monospace, Consolas, monospace',
} as const;

/** `read` marks canvases whose pixels will be read back, which browsers store differently. */
export function makeCanvas(width: number, height: number, read = false): { canvas: HTMLCanvasElement; ctx: Ctx } {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width);
  canvas.height = Math.round(height);
  const ctx = canvas.getContext('2d', { willReadFrequently: read });
  if (!ctx) throw new Error('2D canvas is unavailable');
  return { canvas, ctx };
}

export function toTexture(canvas: HTMLCanvasElement, color = true): THREE.CanvasTexture {
  const texture = new THREE.CanvasTexture(canvas);
  if (color) texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

/** Recolours whatever is already drawn on a transparent canvas. */
export function tinted(source: HTMLCanvasElement, color: string): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(source.width, source.height);
  ctx.drawImage(source, 0, 0);
  ctx.globalCompositeOperation = 'source-in';
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  return canvas;
}

/** Tiling greyscale noise. `weave` adds the over-under pattern of book cloth. */
export function noiseTile(size: number, strength: number, weave: boolean, seed = 7): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(size, size);
  const random = seeded(seed);
  const image = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const thread = weave ? (((x >> 1) + (y >> 1)) % 2 ? 1 : -1) * 0.5 : 0;
      const v = 128 + (thread + (random() - 0.5) * 1.6) * strength;
      const i = (y * size + x) * 4;
      image.data[i] = image.data[i + 1] = image.data[i + 2] = v;
      image.data[i + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  return canvas;
}

export function fillPattern(ctx: Ctx, tile: HTMLCanvasElement, alpha: number, mode: GlobalCompositeOperation): void {
  const pattern = ctx.createPattern(tile, 'repeat');
  if (!pattern) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.globalCompositeOperation = mode;
  ctx.fillStyle = pattern;
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.restore();
}

export function wrapText(ctx: Ctx, text: string, width: number): string[] {
  const lines: string[] = [];
  for (const paragraph of text.split('\n')) {
    let line = '';
    for (const word of paragraph.split(' ')) {
      const candidate = line ? `${line} ${word}` : word;
      if (line && ctx.measureText(candidate).width > width) {
        lines.push(line);
        line = word;
      } else {
        line = candidate;
      }
    }
    lines.push(line);
  }
  return lines;
}

const imageCache = new Map<string, Promise<HTMLImageElement | null>>();

/** Resolves to null on failure, so a missing picture never blocks a page. */
export function loadImage(src: string): Promise<HTMLImageElement | null> {
  let pending = imageCache.get(src);
  if (!pending) {
    pending = new Promise((resolve) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => {
        console.warn(`Image not found: ${src}`);
        resolve(null);
      };
      image.src = src;
    });
    imageCache.set(src, pending);
  }
  return pending;
}
