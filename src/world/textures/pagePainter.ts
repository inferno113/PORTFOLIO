import { COLORS, PAGE } from '../../config/scene';
import type { Action, Block, Figure, Page } from '../../data/types';
import { drawDiagram, drawPlate, PLATE_BOX } from './plates';
import { FONT, loadImage, makeCanvas, noiseTile, wrapText, type Ctx } from './canvas';

/** A printed link, in page units, so the interface can place a real one over it. */
export interface PageLink {
  action: Action;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface PaintedPage {
  canvas: HTMLCanvasElement;
  links: PageLink[];
}

let grain: HTMLCanvasElement | undefined;

function paper(ctx: Ctx, scale: number, tone: Page['tone'], side: 'left' | 'right'): void {
  const { width, height } = PAGE;
  ctx.fillStyle = tone === 'tinted' ? COLORS.paperTinted : COLORS.paper;
  ctx.fillRect(0, 0, width, height);
  grain ??= noiseTile(256, 26, false, 11);
  const pattern = ctx.createPattern(grain, 'repeat');
  if (pattern) {
    pattern.setTransform(new DOMMatrix().scale(1.2 / scale));
    ctx.save();
    ctx.globalAlpha = 0.16;
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = pattern;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }
  // Shade falling into the gutter.
  const gutter = side === 'left' ? width : 0;
  const shade = ctx.createLinearGradient(gutter, 0, side === 'left' ? width - 190 : 190, 0);
  shade.addColorStop(0, 'rgba(70,42,20,0.42)');
  shade.addColorStop(0.25, 'rgba(70,42,20,0.16)');
  shade.addColorStop(1, 'rgba(70,42,20,0)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, width, height);
}

async function drawFigure(ctx: Ctx, figure: Figure, x: number, y: number, w: number, h: number, frame: boolean): Promise<void> {
  if (figure.kind === 'image') {
    const image = await loadImage(figure.src);
    if (frame) {
      ctx.shadowColor = 'rgba(50,30,15,0.38)';
      ctx.shadowBlur = 26 * ctx.getTransform().a;
      ctx.shadowOffsetY = 10 * ctx.getTransform().a;
      ctx.fillStyle = '#fffdf7';
      ctx.fillRect(x, y, w, h);
      ctx.shadowColor = 'transparent';
      x += 14;
      y += 14;
      w -= 28;
      h -= 28;
    }
    if (!image) {
      ctx.fillStyle = '#d9ccb2';
      ctx.fillRect(x, y, w, h);
      return;
    }
    // Cover-fit, anchored to the top left where headings live.
    const scale = Math.max(w / image.width, h / image.height);
    ctx.drawImage(image, 0, 0, w / scale, h / scale, x, y, w, h);
    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = '#f7ecd6';
    ctx.fillRect(x, y, w, h);
    ctx.restore();
    return;
  }
  const box = figure.kind === 'plate' ? PLATE_BOX : figure.diagram;
  const scale = Math.min(w / box.width, h / box.height);
  // Drawn on its own layer because some plates punch holes in their linework.
  const device = ctx.getTransform().a * scale;
  const layer = makeCanvas(box.width * device, box.height * device);
  layer.ctx.scale(device, device);
  if (figure.kind === 'plate') {
    layer.ctx.strokeStyle = layer.ctx.fillStyle = COLORS.accent;
    layer.ctx.lineWidth = 2;
    layer.ctx.lineJoin = 'round';
    drawPlate(layer.ctx, figure.plate);
  } else {
    drawDiagram(layer.ctx, figure.diagram, COLORS.ink, COLORS.accent, COLORS.inkSoft);
  }
  ctx.drawImage(layer.canvas, x + (w - box.width * scale) / 2, y + (h - box.height * scale) / 2, box.width * scale, box.height * scale);
}

/** Wide pictures take a shorter frame instead of being cropped at the sides. */
async function fittedHeight(figure: Figure, w: number, h: number, frame: boolean): Promise<number> {
  const image = figure.kind === 'image' ? await loadImage(figure.src) : null;
  const mat = frame ? 28 : 0;
  return image ? Math.min(h, ((w - mat) * image.height) / image.width + mat) : h;
}

/** Lays out blocks from the top margin down. Returns the y position reached. */
class PageWriter {
  y: number = PAGE.margin;
  readonly links: PageLink[] = [];

  constructor(private readonly ctx: Ctx) {}

  private lines(value: string, x: number, w: number, font: string, lineHeight: number, color: string, align: CanvasTextAlign = 'left'): void {
    const { ctx } = this;
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = 'alphabetic';
    const anchor = align === 'center' ? x + w / 2 : align === 'right' ? x + w : x;
    for (const l of wrapText(ctx, value, w)) {
      ctx.fillText(l, anchor, this.y + lineHeight * 0.76);
      this.y += lineHeight;
    }
  }

  async write(block: Block): Promise<void> {
    const { ctx } = this;
    const saved = this.y;
    const x = block.at?.x ?? PAGE.margin;
    const w = block.at?.w ?? PAGE.width - PAGE.margin * 2;
    if (block.at) this.y = block.at.y;

    switch (block.type) {
      case 'label':
        ctx.letterSpacing = '5px';
        this.lines(block.text.toUpperCase(), x, w, `600 23px ${FONT.sans}`, 34, COLORS.accent, block.align);
        ctx.letterSpacing = '0px';
        this.y += 14;
        break;
      case 'title': {
        const size = block.size ?? 96;
        ctx.letterSpacing = `${-size * 0.018}px`;
        this.lines(block.text, x, w, `${block.italic ? 'italic ' : ''}600 ${size}px ${FONT.serif}`, size * 0.92, COLORS.ink, block.align);
        ctx.letterSpacing = '0px';
        this.y += size * 0.2;
        break;
      }
      case 'numeral': {
        const size = block.size ?? 300;
        ctx.letterSpacing = `${-size * 0.03}px`;
        this.lines(block.text, x, w, `400 ${size}px ${FONT.figures}`, size * 0.86, COLORS.accent, block.align);
        ctx.letterSpacing = '0px';
        break;
      }
      case 'lead': {
        const size = block.size ?? 44;
        this.lines(block.text, x, w, `italic 600 ${size}px ${FONT.serif}`, size * 1.22, COLORS.inkSoft);
        this.y += 20;
        break;
      }
      case 'quote': {
        const size = block.size ?? 64;
        this.lines(block.text, x, w, `italic 500 ${size}px ${FONT.serif}`, size * 1.06, COLORS.ink);
        this.y += 18;
        break;
      }
      case 'text':
        this.paragraph(block.text, x, w, block.dropCap ?? false);
        break;
      case 'script': {
        const size = block.size ?? 64;
        ctx.save();
        ctx.translate(x, this.y + size);
        ctx.rotate(((block.tilt ?? -3) * Math.PI) / 180);
        ctx.font = `${size}px ${FONT.script}`;
        ctx.fillStyle = COLORS.accent;
        ctx.textBaseline = 'alphabetic';
        let fitted: number = size;
        while (ctx.measureText(block.text).width > w && fitted > 24) ctx.font = `${(fitted -= 2)}px ${FONT.script}`;
        ctx.textAlign = block.align ?? 'left';
        const start = block.align === 'center' ? w / 2 : block.align === 'right' ? w : 0;
        ctx.fillText(block.text, start, 0);
        // A trace of a second stroke: the hairlines are too fine for a page seen at arm's length.
        ctx.strokeStyle = COLORS.accent;
        ctx.lineWidth = fitted * 0.012;
        ctx.strokeText(block.text, start, 0);
        ctx.restore();
        this.y += size * 1.65;
        break;
      }
      case 'note':
        ctx.font = `italic 600 37px ${FONT.serif}`;
        ctx.fillStyle = COLORS.pencil;
        ctx.textAlign = 'left';
        ctx.fillText(`[ ${block.text} ]`, x, this.y + 32);
        this.y += 56;
        break;
      case 'rule':
        ctx.fillStyle = COLORS.gold;
        ctx.fillRect(x, this.y + 14, block.short ? 110 : w, block.short ? 4 : 1.6);
        this.y += 42;
        break;
      case 'space':
        this.y += block.h;
        break;
      case 'list':
        block.items.forEach((item, i) => {
          const top = this.y;
          this.listItem(item.action ? `${item.title} →` : item.title, item.text, x, w, block.numbered ? i + 1 : undefined);
          if (item.action) this.links.push({ action: item.action, x: x - 12, y: top - 6, w: w + 12, h: this.y - top - 6 });
        });
        this.y += 12;
        break;
      case 'facts':
        for (const [key, value] of block.rows) this.fact(key, value, x, w);
        this.y += 16;
        break;
      case 'timeline':
        this.timeline(block.items, x, w);
        break;
      case 'tags':
        this.lines(block.items.join('  ·  '), x, w, `italic 600 35px ${FONT.serif}`, 45, COLORS.ink);
        this.y += 18;
        break;
      case 'figure': {
        const height = await fittedHeight(block.figure, w, block.h, block.frame ?? false);
        ctx.save();
        ctx.translate(x + w / 2, this.y + height / 2);
        ctx.rotate(((block.tilt ?? 0) * Math.PI) / 180);
        await drawFigure(ctx, block.figure, -w / 2, -height / 2, w, height, block.frame ?? false);
        ctx.restore();
        this.y += height + 18;
        if (block.caption) {
          this.lines(block.caption, x, w, `italic 600 30px ${FONT.serif}`, 38, COLORS.inkSoft, 'right');
        }
        this.y += 22;
        break;
      }
      case 'actions':
        this.actions(block.items, x, w);
        break;
    }
    if (block.at) this.y = saved;
  }

  private paragraph(value: string, x: number, w: number, dropCap: boolean): void {
    const { ctx } = this;
    const lineHeight = 48;
    const font = `500 32.5px ${FONT.sans}`;
    if (!dropCap) {
      this.lines(value, x, w, font, lineHeight, COLORS.ink);
      this.y += 22;
      return;
    }
    const capSize = 166;
    const top = this.y;
    ctx.font = `600 ${capSize}px ${FONT.serif}`;
    ctx.fillStyle = COLORS.accent;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    const indent = ctx.measureText(value[0]).width + 16;
    ctx.fillText(value[0], x - 4, this.y + lineHeight * 2 + 35);
    // Three indented lines beside the capital, then full measure.
    ctx.font = font;
    const words = value.slice(1).split(' ');
    const beside: string[] = [];
    while (beside.length < 3 && words.length) {
      let l = words.shift() ?? '';
      while (words.length && ctx.measureText(`${l} ${words[0]}`).width <= w - indent) l += ` ${words.shift()}`;
      beside.push(l);
    }
    beside.forEach((l) => this.lines(l, x + indent, w, font, lineHeight, COLORS.ink));
    if (words.length) this.lines(words.join(' '), x, w, font, lineHeight, COLORS.ink);
    // A short paragraph must still clear the capital.
    this.y = Math.max(this.y, top + lineHeight * 3) + 22;
  }

  private listItem(title: string, body: string | undefined, x: number, w: number, number?: number): void {
    const { ctx } = this;
    const indent = number === undefined ? 0 : 84;
    if (number !== undefined) {
      ctx.font = `italic 500 56px ${FONT.serif}`;
      ctx.fillStyle = COLORS.accent;
      ctx.textAlign = 'left';
      ctx.fillText(String(number), x, this.y + 44);
    }
    this.lines(title, x + indent, w - indent, `600 46px ${FONT.serif}`, 52, COLORS.ink);
    if (body) this.lines(body, x + indent, w - indent, `500 29.5px ${FONT.sans}`, 41, COLORS.inkSoft);
    this.y += number === undefined ? 16 : 30;
  }

  private fact(key: string, value: string, x: number, w: number): void {
    const { ctx } = this;
    const top = this.y;
    ctx.font = `600 22px ${FONT.sans}`;
    ctx.letterSpacing = '3px';
    ctx.fillStyle = COLORS.inkSoft;
    ctx.textAlign = 'left';
    ctx.fillText(key.toUpperCase(), x, top + 44);
    ctx.letterSpacing = '0px';
    this.y = top + 8;
    this.lines(value, x + 260, w - 260, `600 43px ${FONT.serif}`, 52, COLORS.ink);
    this.y += 14;
    ctx.fillStyle = 'rgba(168,121,58,0.45)';
    ctx.fillRect(x, this.y, w, 1.4);
    this.y += 6;
  }

  private timeline(items: { when: string; title: string; text?: string }[], x: number, w: number): void {
    const { ctx } = this;
    const axis = x + 178;
    const start = this.y + 26;
    let last = start;
    for (const item of items) {
      const top = this.y;
      ctx.font = `italic 500 62px ${FONT.serif}`;
      ctx.fillStyle = COLORS.accent;
      ctx.textAlign = 'left';
      ctx.fillText(item.when, x, top + 44);
      last = top + 26;
      ctx.beginPath();
      ctx.arc(axis, last, 8, 0, Math.PI * 2);
      ctx.fillStyle = COLORS.gold;
      ctx.fill();
      this.lines(item.title, axis + 44, w - 222, `600 44px ${FONT.serif}`, 50, COLORS.ink);
      if (item.text) this.lines(item.text, axis + 44, w - 222, `500 29px ${FONT.sans}`, 38, COLORS.inkSoft);
      this.y += 60;
    }
    ctx.fillStyle = 'rgba(168,121,58,0.6)';
    ctx.fillRect(axis - 1, start, 2, last - start);
    this.y -= 26;
  }

  private actions(items: Action[], x: number, w: number): void {
    const { ctx } = this;
    this.y += 14;
    let cx = x;
    items.forEach((action, i) => {
      const primary = i === 0 && action.kind !== 'spread';
      const label = action.kind === 'href' ? `${action.label} ↗` : `${action.label} →`;
      ctx.font = `600 27px ${FONT.sans}`;
      const width = ctx.measureText(label).width + (primary ? 60 : 44);
      if (cx + width > x + w) {
        cx = x;
        this.y += 78;
      }
      ctx.fillStyle = COLORS.ink;
      if (primary) ctx.fillRect(cx, this.y, width, 62);
      else {
        ctx.strokeStyle = COLORS.ink;
        ctx.lineWidth = 2;
        ctx.strokeRect(cx + 1, this.y + 1, width - 2, 60);
      }
      ctx.fillStyle = primary ? COLORS.paper : COLORS.ink;
      ctx.textAlign = 'center';
      ctx.fillText(label, cx + width / 2, this.y + 40);
      this.links.push({ action, x: cx, y: this.y, w: width, h: 62 });
      cx += width + 16;
    });
    this.y += 84;
  }
}

/** Longest uninterrupted stretch of painting. */
const SLICE_MS = 5;

export interface PaintOptions {
  page: Page;
  side: 'left' | 'right';
  /** Printed at the foot of the page. */
  folio: number;
  runningTitle: string;
  textureWidth: number;
}

export async function paintPage({ page, side, folio, runningTitle, textureWidth }: PaintOptions): Promise<PaintedPage> {
  const scale = textureWidth / PAGE.width;
  const { canvas, ctx } = makeCanvas(textureWidth, PAGE.height * scale);
  ctx.scale(scale, scale);
  paper(ctx, scale, page.tone, side);

  const writer = new PageWriter(ctx);
  let began = performance.now();
  for (const block of page.blocks) {
    await writer.write(block);
    // Paint in short stretches and let frames through, so printing never shows as a stutter.
    if (performance.now() - began > SLICE_MS) {
      await new Promise((resume) => setTimeout(resume));
      began = performance.now();
    }
  }

  const foot = PAGE.height - 48;
  if (import.meta.env.DEV && writer.y > foot - 14) {
    console.warn(`Page overflow: "${runningTitle}" page ${folio} runs to ${Math.round(writer.y)} of ${foot - 14}`);
  }
  ctx.fillStyle = COLORS.inkSoft;
  ctx.textAlign = side === 'left' ? 'left' : 'right';
  ctx.font = `600 27px ${FONT.serif}`;
  const outer = side === 'left' ? PAGE.margin : PAGE.width - PAGE.margin;
  ctx.fillText(String(folio), outer, foot);
  ctx.textAlign = side === 'left' ? 'right' : 'left';
  ctx.font = `italic 600 27px ${FONT.serif}`;
  ctx.fillText(runningTitle, side === 'left' ? PAGE.width - PAGE.margin : PAGE.margin, foot);

  return { canvas, links: writer.links };
}

/** Half-title shown when the cover first opens. */
export function paintFlyleaf(title: string, author: string, textureWidth: number): HTMLCanvasElement {
  const scale = textureWidth / PAGE.width;
  const { canvas, ctx } = makeCanvas(textureWidth, PAGE.height * scale);
  ctx.scale(scale, scale);
  paper(ctx, scale, 'ivory', 'right');
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.ink;
  ctx.font = `600 92px ${FONT.serif}`;
  wrapText(ctx, title, 720).forEach((l, i) => ctx.fillText(l, 500, 520 + i * 90));
  ctx.fillStyle = COLORS.gold;
  ctx.fillRect(450, 760, 100, 3);
  ctx.fillStyle = COLORS.accent;
  ctx.font = `64px ${FONT.script}`;
  ctx.fillText(author, 500, 860);
  return canvas;
}

/** The dark side of a page that turns into a detail page: a gilt frame on night-brown paper. Symmetrical, as it is seen mirrored. */
export function paintNightLeaf(textureWidth: number): HTMLCanvasElement {
  const scale = textureWidth / PAGE.width;
  const { canvas, ctx } = makeCanvas(textureWidth, PAGE.height * scale);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#2b1d14';
  ctx.fillRect(0, 0, PAGE.width, PAGE.height);
  ctx.strokeStyle = ctx.fillStyle = '#c1924c';
  for (const [inset, weight] of [[44, 5], [62, 2]]) {
    ctx.lineWidth = weight;
    ctx.strokeRect(inset, inset, PAGE.width - inset * 2, PAGE.height - inset * 2);
  }
  ctx.translate(PAGE.width / 2, PAGE.height / 2);
  ctx.rotate(Math.PI / 4);
  ctx.lineWidth = 3;
  ctx.strokeRect(-70, -70, 140, 140);
  ctx.fillRect(-26, -26, 52, 52);
  return canvas;
}

export function paintBlankPaper(textureWidth: number): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(textureWidth, textureWidth);
  ctx.fillStyle = COLORS.paper;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  return canvas;
}
