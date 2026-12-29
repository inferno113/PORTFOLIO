import * as THREE from 'three';
import type { Binding } from '../../data/types';
import { seeded } from '../../utils/math';
import { fillPattern, makeCanvas, noiseTile, tinted, toTexture, type Ctx } from './canvas';

/**
 * Bookbinding materials. Photographed leather and linen supply the grain; the
 * artwork is pressed into it. Every layer drives colour, shine and relief
 * together, which is what makes gilding read as metal rather than as paint.
 */

/** Greyscale height tiles, about 1000 px to 27 cm. */
const tiles: Partial<Record<Binding, HTMLCanvasElement>> = {};

export function setBindingTile(binding: Binding, image: HTMLImageElement | null): void {
  if (!image) return;
  const { canvas, ctx } = makeCanvas(image.width, image.height);
  ctx.drawImage(image, 0, 0);
  tiles[binding] = canvas;
}

export function bindingTile(binding: Binding): HTMLCanvasElement {
  return (tiles[binding] ??= noiseTile(256, binding === 'linen' ? 44 : 30, binding === 'linen', binding.length));
}

/** Tangent-space normals from the brightness of a canvas. `wrap` keeps tiles seamless. */
export function reliefMap(source: Ctx, strength: number, wrap = false): THREE.CanvasTexture {
  const { width: w, height: h } = source.canvas;
  const pixels = source.getImageData(0, 0, w, h).data;
  const height = new Uint8Array(w * h);
  for (let i = 0; i < height.length; i++) height[i] = pixels[i * 4 + 1];

  const image = source.createImageData(w, h);
  const out = image.data;
  const k = strength / 255;
  for (let y = 0; y < h; y++) {
    const up = (y > 0 ? y - 1 : wrap ? h - 1 : 0) * w;
    const down = (y < h - 1 ? y + 1 : wrap ? 0 : h - 1) * w;
    const row = y * w;
    for (let x = 0; x < w; x++) {
      const left = x > 0 ? x - 1 : wrap ? w - 1 : 0;
      const right = x < w - 1 ? x + 1 : wrap ? 0 : w - 1;
      const dx = (height[row + right] - height[row + left]) * k;
      const dy = (height[down + x] - height[up + x]) * k;
      const n = 127.5 / Math.sqrt(dx * dx + dy * dy + 1);
      const i = (row + x) * 4;
      out[i] = 127.5 - dx * n;
      out[i + 1] = 127.5 + dy * n;
      out[i + 2] = 127.5 + n;
      out[i + 3] = 255;
    }
  }
  const { canvas, ctx } = makeCanvas(w, h);
  ctx.putImageData(image, 0, 0);
  const texture = toTexture(canvas, false);
  if (wrap) texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

export interface CoverMaps {
  map: THREE.Texture;
  /** G = roughness, B = metalness. */
  surface: THREE.Texture;
  normal: THREE.Texture;
}

export interface Layers {
  /** Gold leaf. */
  foil: Ctx;
  /** Pigment stamped into the material. */
  ink: Ctx;
  /** Tooling without colour: visible only as a change of relief. */
  blind: Ctx;
}

export interface BindingJob {
  width: number;
  height: number;
  binding: Binding;
  cloth: string;
  inkColor: string;
  foilColor: string;
  seed: number;
  paint: (layers: Layers) => void;
  /** Large areas of another material, laid before the artwork. */
  dress?: (color: Ctx) => void;
  /** Size of the grain relative to life. */
  grain?: number;
  /** How unevenly it has aged, 0..1. */
  age?: number;
  /** Extra shaping of the relief: white is high, black is low. */
  shape?: (relief: Ctx) => void;
}

let speckle: HTMLCanvasElement | undefined;

/** Uneven black specks used to rub gilding and pigment away. */
function wearTile(): HTMLCanvasElement {
  if (speckle) return speckle;
  const { canvas, ctx } = makeCanvas(512, 512);
  const random = seeded(311);
  ctx.fillStyle = '#000';
  for (let i = 0; i < 5200; i++) {
    ctx.globalAlpha = random() ** 2;
    const r = random() ** 4 * 3.4 + 0.35;
    ctx.beginPath();
    ctx.ellipse(random() * 512, random() * 512, r * (1 + random()), r, random() * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  return (speckle = canvas);
}

export function bind(job: BindingJob): CoverMaps {
  const { width, height, binding, seed } = job;
  const leather = binding === 'leather';
  const tile = scaled(bindingTile(binding), job.grain ?? 1);
  const layer = (): Ctx => {
    const { ctx } = makeCanvas(width, height);
    ctx.fillStyle = ctx.strokeStyle = '#fff';
    ctx.lineJoin = ctx.lineCap = 'round';
    ctx.textBaseline = 'alphabetic';
    return ctx;
  };
  const layers: Layers = { foil: layer(), ink: layer(), blind: layer() };
  job.paint(layers);
  fillPattern(layers.foil, wearTile(), 0.4, 'destination-out');
  fillPattern(layers.ink, wearTile(), 0.45, 'destination-out');

  // --- Colour: dye, grain, patina, then handling along the edges -------------
  const { canvas: colorCanvas, ctx: color } = makeCanvas(width, height);
  color.fillStyle = job.cloth;
  color.fillRect(0, 0, width, height);
  job.dress?.(color);
  fillPattern(color, tile, leather ? 0.6 : 0.8, 'soft-light');
  patina(color, seed, leather, job.age ?? 1);
  color.drawImage(tinted(layers.blind.canvas, 'rgba(0,0,0,0.42)'), 0, 0);
  color.drawImage(tinted(layers.ink.canvas, job.inkColor), 0, 0);
  color.drawImage(tinted(layers.foil.canvas, job.foilColor), 0, 0);

  // --- Shine ------------------------------------------------------------------
  const { canvas: surfaceCanvas, ctx: surface } = makeCanvas(width, height);
  surface.fillStyle = leather ? 'rgb(0,138,0)' : 'rgb(0,214,0)';
  surface.fillRect(0, 0, width, height);
  fillPattern(surface, tile, leather ? 0.3 : 0.12, 'soft-light');
  // Half metal, half paint: pure metal goes dark wherever it has only a dark room to reflect.
  surface.drawImage(tinted(layers.foil.canvas, 'rgb(0,104,92)'), 0, 0);

  // --- Relief: tooling and gilding are pressed below the grain ----------------
  const { ctx: relief } = makeCanvas(width, height, true);
  relief.fillStyle = '#808080';
  relief.fillRect(0, 0, width, height);
  fillPattern(relief, tile, leather ? 0.5 : 0.62, 'source-over');
  job.shape?.(relief);
  for (const pressed of [layers.blind, layers.foil]) {
    relief.globalAlpha = 0.7;
    relief.drawImage(tinted(pressed.canvas, '#474747'), 0, 0);
  }

  return {
    map: toTexture(colorCanvas),
    surface: toTexture(surfaceCanvas, false),
    normal: reliefMap(relief, leather ? 2.1 : 1.7),
  };
}

function scaled(tile: HTMLCanvasElement, factor: number): HTMLCanvasElement {
  if (factor === 1) return tile;
  const { canvas, ctx } = makeCanvas(tile.width * factor, tile.height * factor);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(tile, 0, 0, canvas.width, canvas.height);
  return canvas;
}

/** Uneven ageing: broad cloudy variation, and scuffed, handled edges. */
function patina(ctx: Ctx, seed: number, leather: boolean, age: number): void {
  const { width: w, height: h } = ctx.canvas;
  const random = seeded(seed);
  ctx.save();
  for (let i = 0; i < 46; i++) {
    const x = random() * w;
    const y = random() * h;
    const r = (0.08 + random() * 0.3) * h;
    const cloud = ctx.createRadialGradient(x, y, 0, x, y, r);
    const tone = random() < 0.6 ? '0,0,0' : '255,226,180';
    cloud.addColorStop(0, `rgba(${tone},${(leather ? 0.11 : 0.06) * age * (0.4 + random())})`);
    cloud.addColorStop(1, `rgba(${tone},0)`);
    ctx.fillStyle = cloud;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  const rub = leather ? '214,150,96' : '226,212,186';
  for (let i = 0; i < 420; i++) {
    const along = random();
    const inset = random() ** 3 * 0.035 * h;
    const side = Math.floor(random() * 3);
    const x = side === 0 ? w - inset : along * w;
    const y = side === 0 ? along * h : side === 1 ? inset : h - inset;
    ctx.strokeStyle = `rgba(${rub},${0.05 + random() * (leather ? 0.2 : 0.14)})`;
    ctx.lineWidth = 0.5 + random() * 1.6;
    ctx.beginPath();
    ctx.moveTo(x, y);
    const run = (4 + random() * 22) * (side === 0 ? 0.25 : 1);
    ctx.lineTo(x + (random() - 0.5) * run, y + (random() - 0.5) * (side === 0 ? 34 : 5));
    ctx.stroke();
  }
  ctx.restore();
}
