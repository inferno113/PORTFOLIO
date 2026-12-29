import * as THREE from 'three';
import type { Book, CoverArt } from '../../data/types';
import { seeded } from '../../utils/math';
import { bind, type CoverMaps, type Layers } from './bindings';
import { FONT, makeCanvas, toTexture, wrapText, type Ctx } from './canvas';
import { drawLaurel } from './plates';

/** Cover artwork, drawn at about 37 px to the centimetre. */
const W = 768;
const H = 1048;

/** The panel to the right of the hinge, and its centre line. */
const PANEL = { x: 112, y: 44, w: W - 156, h: H - 88 } as const;
const MID = PANEL.x + PANEL.w / 2;

const centred = (ctx: Ctx, value: string, y: number, font: string, spacing = 0, x = MID): void => {
  ctx.font = font;
  ctx.letterSpacing = `${spacing}px`;
  ctx.textAlign = 'center';
  ctx.fillText(value, x + spacing / 2, y);
  ctx.letterSpacing = '0px';
};

/** Largest size, up to `size`, at which the text fits the width. */
const fitted = (ctx: Ctx, text: string, width: number, size: number, style = '600'): number => {
  do ctx.font = `${style} ${size}px ${FONT.serif}`;
  while (ctx.measureText(text).width > width && --size > 24);
  return size;
};

const titleLines = (ctx: Ctx, title: string, y: number, size: number, font = `600 ${size}px ${FONT.serif}`): void => {
  ctx.font = font;
  const lines = wrapText(ctx, title, 500);
  lines.forEach((l, i) => centred(ctx, l, y + i * size * 0.94, font));
};

/** Small lettering in the typeface of an editor. */
const code = (ctx: Ctx, text: string, x: number, y: number, size: number, align: CanvasTextAlign = 'left'): void => {
  ctx.font = `500 ${size}px ${FONT.mono}`;
  ctx.textAlign = align;
  ctx.fillText(text, x, y);
};

/** Parallel rules around the panel, as rolled by a finishing tool: [inset, thickness]. */
const fillets = (ctx: Ctx, rules: [number, number][]): void => {
  for (const [inset, thickness] of rules) {
    ctx.lineWidth = thickness;
    ctx.strokeRect(PANEL.x + inset, PANEL.y + inset, PANEL.w - inset * 2, PANEL.h - inset * 2);
  }
};

const leaf = (ctx: Ctx, x: number, y: number, angle: number, length: number): void => {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(length * 0.45, -length * 0.3, length, 0);
  ctx.quadraticCurveTo(length * 0.45, length * 0.3, 0, 0);
  ctx.fill();
  ctx.restore();
};

/** Corner ornament: two scrolls growing along the edges, with leaves between. */
const flourish = (ctx: Ctx, x: number, y: number, quarter: number, size: number): void => {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((quarter * Math.PI) / 2);
  for (const mirrored of [false, true]) {
    ctx.save();
    if (mirrored) ctx.transform(0, 1, 1, 0, 0, 0);
    ctx.lineWidth = size * 0.022;
    ctx.beginPath();
    ctx.moveTo(size * 0.1, size * 0.1);
    ctx.bezierCurveTo(size * 0.36, size * 0.02, size * 0.62, size * 0.3, size * 0.9, size * 0.12);
    // Curl at the tip.
    for (let i = 0; i <= 26; i++) {
      const a = -0.5 + i * 0.2;
      const r = size * 0.075 * (1 - i / 34);
      ctx.lineTo(size * 0.88 + Math.cos(a) * r, size * 0.19 + Math.sin(a) * r);
    }
    ctx.stroke();
    leaf(ctx, size * 0.3, size * 0.09, 0.55, size * 0.2);
    leaf(ctx, size * 0.5, size * 0.17, -0.75, size * 0.17);
    leaf(ctx, size * 0.64, size * 0.21, 0.75, size * 0.18);
    ctx.restore();
  }
  leaf(ctx, size * 0.1, size * 0.1, Math.PI / 4, size * 0.34);
  ctx.beginPath();
  ctx.arc(size * 0.1, size * 0.1, size * 0.035, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
};

const corners = (ctx: Ctx, inset: number, size: number): void => {
  const [l, t, r, b] = [PANEL.x + inset, PANEL.y + inset, PANEL.x + PANEL.w - inset, PANEL.y + PANEL.h - inset];
  [[l, t], [r, t], [r, b], [l, b]].forEach(([x, y], quarter) => flourish(ctx, x, y, quarter, size));
};

/** Each artwork is composed differently; none is a recolour of another. */
const artwork: Record<CoverArt, (l: Layers, title: string) => void> = {
  author({ foil, blind }, title) {
    // Biography in full calf: rolled fillets, corner scrolls, a medallion.
    fillets(foil, [[10, 5], [20, 1.6], [96, 1.6]]);
    fillets(blind, [[34, 2], [52, 14], [70, 2]]);
    corners(foil, 100, 128);
    titleLines(foil, title, 372, fitted(foil, title, 380, 98)); // inside the inner frame
    foil.lineWidth = 2;
    for (const [rx, ry] of [[132, 104], [124, 96]]) {
      foil.beginPath();
      foil.ellipse(MID, 600, rx, ry, 0, 0, Math.PI * 2);
      foil.stroke();
    }
    for (let i = 0; i < 44; i++) {
      const a = (i / 44) * Math.PI * 2;
      leaf(foil, MID + Math.cos(a) * 137, 600 + Math.sin(a) * 108, a + 0.9, 15);
    }
    // The classical medallion, holding a very modern monogram.
    code(foil, '</>', MID, 624, 82, 'center');
    centred(foil, 'TANISHK DEORE', 836, `600 21px ${FONT.sans}`, 8);
  },
  workshop({ foil, ink, blind }, title) {
    // Drawing-office cloth: a fine printed grid and one gilt construction.
    ink.lineWidth = 1;
    for (let i = 0; i <= 34; i++) {
      ink.globalAlpha = i % 5 ? 0.16 : 0.36;
      ink.beginPath();
      ink.moveTo(PANEL.x + i * 18, PANEL.y);
      ink.lineTo(PANEL.x + i * 18, PANEL.y + PANEL.h);
      ink.stroke();
    }
    for (let i = 0; i <= 53; i++) {
      ink.globalAlpha = i % 5 ? 0.16 : 0.36;
      ink.beginPath();
      ink.moveTo(PANEL.x, PANEL.y + i * 18);
      ink.lineTo(PANEL.x + PANEL.w, PANEL.y + i * 18);
      ink.stroke();
    }
    ink.globalAlpha = 0.9;
    const [cx, cy] = [MID, 636];
    const iso = (ctx: Ctx, s: number): void => {
      const h = s * 0.866;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) ctx.lineTo(cx + (i % 3 === 0 ? 0 : i < 3 ? h : -h), cy + [-s, -s / 2, s / 2, s, s / 2, -s / 2][i]);
      ctx.closePath();
      for (const [x, y] of [[0, s], [h, -s / 2], [-h, -s / 2]]) {
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + x, cy + y);
      }
      ctx.stroke();
    };
    foil.lineWidth = 4;
    iso(foil, 196);
    foil.lineWidth = 2;
    iso(foil, 98);
    blind.lineWidth = 3;
    iso(blind, 147);
    // Construction lines and dimensions.
    ink.lineWidth = 1.8;
    ink.setLineDash([10, 7]);
    ink.beginPath();
    ink.arc(cx, cy, 222, 0, Math.PI * 2);
    ink.stroke();
    ink.setLineDash([]);
    ink.beginPath();
    for (const x of [-170, 170]) {
      ink.moveTo(cx + x, cy + 236);
      ink.lineTo(cx + x, cy + 268);
    }
    ink.moveTo(cx - 170, cy + 258);
    ink.lineTo(cx + 170, cy + 258);
    ink.stroke();
    fillets(foil, [[0, 3]]);
    foil.textAlign = 'left';
    foil.font = `600 106px ${FONT.serif}`;
    foil.fillText('The', 148, 176);
    foil.fillText(title.replace(/^The /, ''), 148, 270);
    foil.fillRect(152, 326, 76, 4);
    code(foil, '$ ls ./projects', 152, 968, 27);
  },
  milestones({ foil, blind }, title) {
    // Presentation binding: rays tooled blind into the leather, laurel in gold.
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * Math.PI * 2;
      blind.lineWidth = i % 2 ? 2 : 5;
      blind.beginPath();
      blind.moveTo(MID + Math.cos(a) * 236, 440 + Math.sin(a) * 236);
      blind.lineTo(MID + Math.cos(a) * 1100, 440 + Math.sin(a) * 1100);
      blind.stroke();
    }
    fillets(foil, [[8, 4], [18, 1.5]]);
    foil.lineWidth = 3;
    drawLaurel(foil, MID, 440, 178);
    foil.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const r = i % 2 ? 24 : 60;
      foil.lineTo(MID + Math.cos(a) * r, 440 + Math.sin(a) * r);
    }
    foil.fill();
    titleLines(foil, title, 812, fitted(foil, title, 500, 108));
    foil.fillRect(MID - 44, 846, 88, 3);
    code(foil, 'awards & achievements', MID, 906, 25, 'center');
  },
  handbook({ foil, ink, blind }, title) {
    // Field guide: nine specimens in a ruled frame.
    void title;
    fillets(foil, [[0, 4], [9, 1.4]]);
    centred(foil, 'The Engineer’s', 168, `italic 500 64px ${FONT.serif}`);
    centred(foil, 'Handbook', 272, `600 116px ${FONT.serif}`);
    foil.fillRect(MID - 150, 312, 300, 2);
    const symbols: ((c: Ctx) => void)[] = [
      (c) => { c.font = `600 84px ${FONT.serif}`; c.textAlign = 'center'; c.fillText('{ }', 0, 26); },
      (c) => { for (let i = 0; i < 3; i++) { c.beginPath(); c.ellipse(0, -32 + i * 30, 42, 13, 0, 0, Math.PI * 2); c.stroke(); } },
      (c) => { for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * 44, Math.sin(a) * 44); c.stroke(); c.beginPath(); c.arc(Math.cos(a) * 46, Math.sin(a) * 46, 7, 0, 6.283); c.fill(); } },
      (c) => { c.strokeRect(-44, -35, 88, 70); c.beginPath(); c.moveTo(-28, -12); c.lineTo(-12, 1); c.lineTo(-28, 14); c.moveTo(-3, 17); c.lineTo(26, 17); c.stroke(); },
      (c) => { c.beginPath(); for (let i = 0; i <= 40; i++) { const a = (i / 40) * 6.283; const r = i % 4 < 2 ? 46 : 37; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.stroke(); c.beginPath(); c.arc(0, 0, 15, 0, 6.283); c.stroke(); },
      (c) => { c.strokeRect(-40, -5, 36, 36); c.strokeRect(4, -5, 36, 36); c.strokeRect(-18, -46, 36, 36); },
      (c) => { c.beginPath(); c.moveTo(0, -40); c.lineTo(-34, 5); c.moveTo(0, -40); c.lineTo(34, 5); c.moveTo(-34, 5); c.lineTo(-48, 40); c.moveTo(-34, 5); c.lineTo(-19, 40); c.stroke(); for (const [x, y] of [[0, -40], [-34, 5], [34, 5], [-48, 40], [-19, 40]]) { c.beginPath(); c.arc(x, y, 8, 0, 6.283); c.fill(); } },
      (c) => { c.beginPath(); for (let i = 0; i <= 50; i++) c.lineTo(-46 + i * 1.84, Math.sin(i * 0.377) * 30); c.stroke(); },
      (c) => { c.beginPath(); c.moveTo(0, -45); c.lineTo(38, -28); c.lineTo(33, 19); c.lineTo(0, 46); c.lineTo(-33, 19); c.lineTo(-38, -28); c.closePath(); c.stroke(); c.beginPath(); c.moveTo(-16, 2); c.lineTo(-4, 15); c.lineTo(19, -14); c.stroke(); },
    ];
    const cell = 172;
    symbols.forEach((draw, i) => {
      const x = MID - cell * 1.5 + (i % 3) * cell;
      const y = 372 + Math.floor(i / 3) * cell;
      ink.lineWidth = 1.4;
      ink.strokeRect(x + 6, y + 6, cell - 12, cell - 12);
      const target = i % 2 === 0 ? foil : ink;
      target.save();
      target.translate(x + cell / 2, y + cell / 2 - 4);
      target.lineWidth = 3.2;
      draw(target);
      target.restore();
      centred(ink, `fig. ${i + 1}`, y + cell - 14, `italic 500 17px ${FONT.serif}`, 0, x + cell / 2);
    });
    blind.lineWidth = 6;
    blind.strokeRect(MID - cell * 1.5 - 12, 360, cell * 3 + 24, cell * 3 + 24);
    code(foil, 'tools / systems / methods', MID, 954, 22, 'center');
  },
  fieldnotes({ foil, ink, blind }, title) {
    // Running systems: traces pressed into the cloth, services joined to a hub, one of them live.
    const [cx, cy] = [440, 660];
    blind.lineWidth = 5;
    for (let i = 0; i < 13; i++) {
      const y = 430 + i * 42;
      const turn = 190 + ((i * 97) % 340);
      const step = i % 2 ? 26 : -26;
      blind.beginPath();
      blind.moveTo(PANEL.x, y);
      blind.lineTo(turn, y);
      blind.lineTo(turn + 26, y + step);
      blind.lineTo(PANEL.x + PANEL.w, y + step);
      blind.stroke();
    }
    const services: [number, number][] = [[196, 560], [250, 838], [470, 900], [664, 790], [646, 512]];
    const [hubRadius, serviceRadius] = [58, 24];
    blind.save();
    blind.beginPath();
    blind.arc(cx, cy, hubRadius, 0, Math.PI * 2);
    blind.clip();
    blind.clearRect(cx - hubRadius, cy - hubRadius, hubRadius * 2, hubRadius * 2);
    blind.restore();
    ink.lineWidth = 2.4;
    for (const [x, y] of services) {
      // Rim to rim, so that nothing crosses the mark inside the hub.
      const angle = Math.atan2(y - cy, x - cx);
      ink.beginPath();
      ink.moveTo(cx + Math.cos(angle) * hubRadius, cy + Math.sin(angle) * hubRadius);
      ink.lineTo(x - Math.cos(angle) * serviceRadius, y - Math.sin(angle) * serviceRadius);
      ink.stroke();
    }
    foil.lineWidth = 3;
    services.forEach(([x, y], i) => {
      foil.beginPath();
      foil.arc(x, y, serviceRadius, 0, Math.PI * 2);
      foil.stroke();
      foil.beginPath();
      foil.arc(x, y, i === 3 ? 14 : 5, 0, Math.PI * 2);
      foil.fill();
    });
    for (const r of [hubRadius, 48]) {
      foil.beginPath();
      foil.arc(cx, cy, r, 0, Math.PI * 2);
      foil.stroke();
    }
    code(foil, '>_', cx, cy + 13, 40, 'center');
    foil.textAlign = 'left';
    const words = title.split(' ');
    const size = Math.min(...words.map((word) => fitted(foil, word, 510, 128)));
    foil.font = `600 ${size}px ${FONT.serif}`;
    words.forEach((word, i) => foil.fillText(word, 136, 176 + i * size * 0.92));
    foil.fillRect(140, 196 + (words.length - 1) * size * 0.92 + 26, 56, 4);
    code(foil, 'uptime: since 2026', 140, 990, 25);
  },
  nextchapter({ foil, ink }, title) {
    // Night sky over a horizon. The constellation is a history: commits, a branch, and one still to come.
    const random = seeded(41);
    for (let i = 0; i < 260; i++) {
      const target = i % 4 ? ink : foil;
      target.globalAlpha = 0.25 + random() * 0.6;
      target.beginPath();
      target.arc(PANEL.x + random() * PANEL.w, PANEL.y + random() ** 1.3 * 700, 0.7 + random() ** 3 * 2.4, 0, Math.PI * 2);
      target.fill();
    }
    foil.globalAlpha = ink.globalAlpha = 1;
    foil.lineWidth = 1.8;
    const stars: [number, number][] = [[176, 610], [290, 520], [380, 560], [486, 430], [570, 330], [648, 262], [688, 132]];
    foil.beginPath();
    stars.forEach(([x, y]) => foil.lineTo(x, y));
    foil.stroke();
    const branch: [number, number][] = [stars[1], [330, 402], [430, 300], stars[4]];
    foil.setLineDash([9, 8]);
    foil.beginPath();
    branch.forEach(([x, y]) => foil.lineTo(x, y));
    foil.stroke();
    foil.setLineDash([]);
    [...stars.slice(0, -1), ...branch.slice(1, -1)].forEach(([x, y], i) => {
      const r = i === 3 ? 27 : 14;
      foil.beginPath();
      for (let k = 0; k < 8; k++) foil.lineTo(x + Math.cos((k * Math.PI) / 4) * (k % 2 ? r * 0.24 : r), y + Math.sin((k * Math.PI) / 4) * (k % 2 ? r * 0.24 : r));
      foil.fill();
    });
    // The next commit: an open ring, not yet filled in.
    const [headX, headY] = stars[stars.length - 1];
    foil.lineWidth = 3;
    foil.clearRect(headX - 15, headY - 15, 30, 30);
    foil.beginPath();
    foil.arc(headX, headY, 14, 0, Math.PI * 2);
    foil.stroke();
    code(foil, 'HEAD', headX - 26, headY + 8, 24, 'right');
    for (let i = 0; i < 9; i++) {
      foil.lineWidth = 3 - i * 0.27;
      foil.globalAlpha = 1 - i * 0.08;
      foil.beginPath();
      foil.arc(MID, 1560 + i * 17, 820, Math.PI * 1.2, Math.PI * 1.8);
      foil.stroke();
    }
    foil.globalAlpha = 1;
    fillets(foil, [[0, 2.4]]);
    titleLines(foil, title, 870, 84, `italic 600 84px ${FONT.serif}`);
  },
};

const seedOf = (book: Book): number => [...book.id].reduce((sum, c) => sum * 31 + c.charCodeAt(0), 7) >>> 0;

export function paintCover(book: Book): CoverMaps {
  const { cover } = book;
  return bind({
    width: W,
    height: H,
    binding: cover.binding,
    cloth: cover.cloth,
    inkColor: cover.ink,
    foilColor: cover.foil,
    seed: seedOf(book),
    paint: (layers) => {
      artwork[cover.art](layers, book.title);
      // A gilt rule where the spine material meets the sides.
      layers.foil.fillRect(50, 0, 3, H);
    },
    dress: (ctx) => {
      ctx.fillStyle = cover.band;
      ctx.fillRect(0, 0, 50, H);
      const joint = ctx.createLinearGradient(50, 0, 98, 0);
      joint.addColorStop(0, 'rgba(0,0,0,0.1)');
      joint.addColorStop(0.45, 'rgba(0,0,0,0.5)');
      joint.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = joint;
      ctx.fillRect(50, 0, 48, H);
    },
    shape: (ctx) => {
      // The pressed joint along which the cover hinges.
      const groove = ctx.createLinearGradient(54, 0, 100, 0);
      groove.addColorStop(0, 'rgba(0,0,0,0)');
      groove.addColorStop(0.5, 'rgba(0,0,0,0.85)');
      groove.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = groove;
      ctx.fillRect(54, 0, 46, H);
    },
  });
}

/** Heights of the raised cords on a leather spine, 0 at the tail. */
export const cordsOf = (book: Book): readonly number[] => (book.cover.binding === 'leather' ? [0.13, 0.205, 0.795, 0.87] : []);

export function paintSpine(book: Book, widthOverHeight: number): CoverMaps {
  const { cover } = book;
  const height = H;
  const width = Math.max(96, Math.round(height * widthOverHeight));
  const mid = width / 2;
  const cords = cordsOf(book);
  const at = (v: number): number => (1 - v) * height;
  return bind({
    width,
    height,
    binding: cover.binding,
    cloth: cover.cloth,
    inkColor: cover.ink,
    foilColor: cover.foil,
    seed: seedOf(book) + 1,
    paint: ({ foil, blind }) => {
      const rule = (v: number, thickness: number): void => foil.fillRect(0, at(v) - thickness / 2, width, thickness);
      if (cords.length) {
        for (const cord of cords) for (const side of [-1, 1]) rule(cord + side * 0.0215, 2.6);
        rule(0.022, 5);
        rule(0.978, 5);
      } else {
        for (const v of [0.135, 0.865]) {
          rule(v, 5);
          rule(v + 0.0085, 1.6);
          rule(v - 0.0085, 1.6);
        }
        for (const v of [0.03, 0.97]) rule(v, 2.4);
        blind.fillRect(0, at(0.825), width, 3);
        blind.fillRect(0, at(0.175), width, 3);
      }

      foil.save();
      foil.translate(mid, height / 2);
      foil.rotate(-Math.PI / 2);
      const room = height * (cords.length ? 0.53 : 0.62);
      let size = Math.min(84, width * 0.5);
      do foil.font = `600 ${size}px ${FONT.serif}`;
      while (foil.measureText(book.title).width > room && --size > 20);
      foil.textAlign = 'center';
      foil.textBaseline = 'middle';
      foil.fillText(book.title, 0, 4);
      foil.restore();

      foil.textAlign = 'center';
      foil.textBaseline = 'middle';
      foil.font = `600 ${Math.min(52, width * 0.36)}px ${FONT.serif}`;
      foil.fillText(book.numeral, mid, at(cords.length ? 0.925 : 0.918) + 2);
      // A few characters of code where a binder would put a device.
      const tail = at(cords.length ? 0.076 : 0.082);
      foil.font = `500 ${Math.min(46, width * 0.27)}px ${FONT.mono}`;
      foil.fillText(cover.mark, mid, tail);
    },
    dress: (ctx) => {
      // Rounded shoulders fall away from the light and collect dust.
      const round = ctx.createLinearGradient(0, 0, width, 0);
      round.addColorStop(0, 'rgba(0,0,0,0.42)');
      round.addColorStop(0.2, 'rgba(0,0,0,0.04)');
      round.addColorStop(0.8, 'rgba(0,0,0,0.04)');
      round.addColorStop(1, 'rgba(0,0,0,0.42)');
      ctx.fillStyle = round;
      ctx.fillRect(0, 0, width, height);
      for (const cord of cords) {
        const shade = ctx.createLinearGradient(0, at(cord) - 24, 0, at(cord) + 24);
        shade.addColorStop(0, 'rgba(0,0,0,0)');
        shade.addColorStop(0.28, 'rgba(0,0,0,0.3)');
        shade.addColorStop(0.5, 'rgba(255,214,160,0.16)');
        shade.addColorStop(0.72, 'rgba(0,0,0,0.34)');
        shade.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = shade;
        ctx.fillRect(0, at(cord) - 24, width, 48);
      }
    },
  });
}

/**
 * Marbled endpaper glued inside each board: colours floated in bands, then
 * drawn into fine waves with a comb.
 */
export function paintEndpaper(book: Book): THREE.Texture {
  const [w, h] = [384, 524];
  const { canvas, ctx } = makeCanvas(w, h);
  const swatch = makeCanvas(1, 1, true).ctx;
  const palette = [book.cover.endpaper, book.cover.cloth, '#8d7a55', book.cover.endpaper, book.cover.band, '#17120f'].map((c) => {
    swatch.fillStyle = c;
    swatch.fillRect(0, 0, 1, 1);
    return swatch.getImageData(0, 0, 1, 1).data;
  });
  // Close in tone, so the pattern stays quiet around an open page.
  const [ground] = palette;
  for (const color of palette) for (let c = 0; c < 3; c++) color[c] += (ground[c] - color[c]) * 0.5;
  const image = ctx.createImageData(w, h);
  const phase = (seedOf(book) % 100) / 16;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const wander = Math.sin(y * 0.031 + phase) * 2.2;
      const comb = Math.abs((((x + wander) / 5.6) % 1) - 0.5) * 2;
      const drift = Math.sin(x * 0.021 + phase) * 9 + Math.sin(y * 0.017 + x * 0.008 + phase * 2) * 13;
      const v = (y + drift + comb * comb * 6.8 + Math.sin(x * 0.19 + y * 0.05) * 1.1) / 3.5;
      const band = Math.floor(v);
      const t = Math.min(1, (v - band) * 5);
      const a = palette[(((band - 1) * 7) % 6 + 6) % 6];
      const b = palette[((band * 7) % 6 + 6) % 6];
      const i = (y * w + x) * 4;
      for (let c = 0; c < 3; c++) image.data[i + c] = a[c] + (b[c] - a[c]) * t;
      image.data[i + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  return toTexture(canvas);
}
