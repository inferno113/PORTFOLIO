import * as THREE from 'three';
import { profile } from '../../data/profile';
import type { Book } from '../../data/types';
import { paintFlyleaf, paintPage, type PageLink } from '../textures/pagePainter';

export interface SpreadTextures {
  left: THREE.Texture | null;
  right: THREE.Texture;
  links: { left: PageLink[]; right: PageLink[] };
}

/** How many spreads stay in video memory: current, its neighbours, the flyleaf. */
const KEEP = 4;

/**
 * Paints spreads of one book on demand and keeps only the ones nearby.
 * Spread -1 is the flyleaf seen as the cover opens.
 */
export class SpreadCache {
  private readonly entries = new Map<number, Promise<SpreadTextures>>();
  private readonly painted = new Map<number, SpreadTextures>();

  constructor(
    private readonly book: Book,
    private readonly textureWidth: number,
    private readonly upload: (texture: THREE.Texture) => void,
  ) {}

  get(spread: number): Promise<SpreadTextures> {
    const existing = this.entries.get(spread);
    if (existing) {
      this.entries.delete(spread);
      this.entries.set(spread, existing);
      return existing;
    }
    const painting = this.paint(spread).then((textures) => {
      if (this.entries.get(spread) === painting) this.painted.set(spread, textures);
      return textures;
    });
    this.entries.set(spread, painting);
    return painting;
  }

  /** The spread, if it is already painted. */
  peek(spread: number): SpreadTextures | undefined {
    return this.painted.get(spread);
  }

  /** Paints the neighbouring spreads so that turning a page never waits. */
  async prefetch(spread: number): Promise<void> {
    for (const near of [spread + 1, spread - 1]) {
      if (near >= 0 && near < this.book.spreads.length) await this.get(near);
    }
    this.evict(spread);
  }

  private evict(current: number): void {
    for (const key of [...this.entries.keys()]) {
      if (this.entries.size <= KEEP) return;
      if (Math.abs(key - current) <= 1) continue;
      void this.entries.get(key)?.then(release);
      this.entries.delete(key);
      this.painted.delete(key);
    }
  }

  private async paint(spread: number): Promise<SpreadTextures> {
    const { book, textureWidth } = this;
    if (spread < 0) {
      const right = await this.print(paintFlyleaf(book.title, profile.name, textureWidth));
      return { left: null, right, links: { left: [], right: [] } };
    }
    const content = book.spreads[spread];
    const options = { runningTitle: book.title, textureWidth };
    const left = await paintPage({ page: content.left, side: 'left', folio: spread * 2 + 2, ...options });
    const leftTexture = await this.print(left.canvas);
    const right = await paintPage({ page: content.right, side: 'right', folio: spread * 2 + 3, ...options });
    const rightTexture = await this.print(right.canvas);
    return { left: leftTexture, right: rightTexture, links: { left: left.links, right: right.links } };
  }

  /**
   * Moves a painted page to the graphics card. The bitmap is prepared off the
   * main thread and each page gets a frame to itself, so printing never shows
   * as a stutter.
   */
  private async print(canvas: HTMLCanvasElement): Promise<THREE.Texture> {
    const texture = new THREE.Texture(await createImageBitmap(canvas));
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    // Bitmaps arrive top row first; turn them over as they are read.
    texture.flipY = false;
    texture.repeat.y = -1;
    texture.offset.y = 1;
    // Blended between sizes, so that sharpness never changes in the middle of a word.
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.needsUpdate = true;
    await nextFrame();
    this.upload(texture);
    return texture;
  }

  dispose(): void {
    for (const entry of this.entries.values()) void entry.then(release);
    this.entries.clear();
    this.painted.clear();
  }
}

/** Background tabs draw no frames, so a timer stands in for one there. */
const nextFrame = (): Promise<void> =>
  new Promise((resolve) => {
    if (document.hidden) setTimeout(resolve);
    else requestAnimationFrame(() => setTimeout(resolve));
  });

function release(textures: SpreadTextures): void {
  for (const texture of [textures.left, textures.right]) {
    (texture?.image as ImageBitmap | undefined)?.close();
    texture?.dispose();
  }
}
