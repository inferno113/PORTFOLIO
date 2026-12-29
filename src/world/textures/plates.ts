import type { Diagram, DiagramNode, PlateId } from '../../data/types';
import { FONT, type Ctx } from './canvas';

/**
 * Line illustrations in the manner of an old field guide. Each draws inside a
 * 600 x 360 box using the current stroke and fill styles.
 */
type Plate = (ctx: Ctx) => void;

const line = (ctx: Ctx, ...p: number[]): void => {
  ctx.beginPath();
  ctx.moveTo(p[0], p[1]);
  for (let i = 2; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1]);
  ctx.stroke();
};
const circle = (ctx: Ctx, x: number, y: number, r: number, fill = false): void => {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  if (fill) ctx.fill();
  else ctx.stroke();
};
const hatch = (ctx: Ctx, x: number, y: number, w: number, h: number, gap = 7): void => {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.globalAlpha *= 0.45;
  for (let i = -h; i < w; i += gap) line(ctx, x + i, y + h, x + i + h, y);
  ctx.restore();
};
const text = (ctx: Ctx, value: string, x: number, y: number, font: string): void => {
  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(value, x, y);
};

function gear(ctx: Ctx, x: number, y: number, r: number, teeth: number, phase = 0): void {
  ctx.beginPath();
  for (let i = 0; i <= teeth * 4; i++) {
    const a = phase + (i / (teeth * 4)) * Math.PI * 2;
    const radius = i % 4 < 2 ? r : r * 0.86;
    ctx.lineTo(x + Math.cos(a) * radius, y + Math.sin(a) * radius);
  }
  ctx.closePath();
  ctx.stroke();
  circle(ctx, x, y, r * 0.66);
  circle(ctx, x, y, r * 0.2);
  for (let i = 0; i < 6; i++) {
    const a = phase + (i / 6) * Math.PI * 2;
    line(ctx, x + Math.cos(a) * r * 0.2, y + Math.sin(a) * r * 0.2, x + Math.cos(a) * r * 0.66, y + Math.sin(a) * r * 0.66);
  }
}

function cylinder(ctx: Ctx, x: number, y: number, rx: number, h: number, bands: number): void {
  const ry = rx * 0.26;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.stroke();
  line(ctx, x - rx, y, x - rx, y + h);
  line(ctx, x + rx, y, x + rx, y + h);
  for (let i = 1; i <= bands; i++) {
    ctx.beginPath();
    ctx.ellipse(x, y + (h * i) / bands, rx, ry, 0, 0, Math.PI);
    ctx.stroke();
  }
  hatch(ctx, x + rx * 0.45, y + ry, rx * 0.55, h - ry);
}

export function drawLaurel(ctx: Ctx, cx: number, cy: number, r: number): void {
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, Math.PI / 2, side === 1 ? -Math.PI * 0.36 : Math.PI * 1.36, side === 1);
    ctx.stroke();
    for (let i = 0; i < 10; i++) {
      const a = Math.PI / 2 - side * (0.16 + i * 0.245);
      for (const out of [0.8, 1.2]) {
        const x = cx + Math.cos(a) * r * (1 + (out - 1) * 0.55);
        const y = cy + Math.sin(a) * r * (1 + (out - 1) * 0.55);
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(a - side * (Math.PI / 2) + (out > 1 ? -side : side) * -0.5);
        ctx.beginPath();
        ctx.ellipse(r * 0.1, 0, r * 0.155, r * 0.052, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }
}

const plates: Record<PlateId, Plate> = {
  typecase(ctx) {
    const glyphs = ['{ }', '=>', 'fn', '::', '&&', 'λ', '[ ]', '#!', ';', '<T>', '*', '//'];
    for (let i = 0; i < 12; i++) {
      const x = 60 + (i % 4) * 122;
      const y = 24 + Math.floor(i / 4) * 106;
      ctx.strokeRect(x, y, 110, 94);
      ctx.strokeRect(x + 6, y + 6, 98, 82);
      if (i % 5 === 2) hatch(ctx, x + 6, y + 6, 98, 82);
      text(ctx, glyphs[i], x + 55, y + 50, `600 44px ${FONT.serif}`);
    }
  },
  gears(ctx) {
    gear(ctx, 215, 195, 130, 18);
    gear(ctx, 398, 120, 74, 10, 0.16);
    gear(ctx, 462, 258, 82, 11, 0.1);
    line(ctx, 60, 340, 560, 340);
  },
  network(ctx) {
    const points: [number, number][] = [[300, 180], [120, 80], [140, 280], [300, 40], [300, 322], [470, 84], [470, 270], [560, 180], [40, 180]];
    const links = [[0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [0, 6], [1, 3], [3, 5], [5, 7], [6, 7], [4, 6], [2, 4], [1, 8], [2, 8], [1, 2]];
    for (const [a, b] of links) line(ctx, ...points[a], ...points[b]);
    points.forEach(([x, y], i) => {
      ctx.save();
      ctx.globalCompositeOperation = 'destination-out';
      circle(ctx, x, y, i ? 21 : 44, true);
      ctx.restore();
      circle(ctx, x, y, i ? 21 : 44);
      circle(ctx, x, y, i ? 7 : 24, i % 3 !== 0);
    });
  },
  containers(ctx) {
    const box = (x: number, y: number): void => {
      ctx.strokeRect(x, y, 150, 78);
      for (let i = 1; i < 9; i++) line(ctx, x + i * 16.600, y + 10, x + i * 16.600, y + 68);
      line(ctx, x, y, x + 24, y - 18, x + 174, y - 18, x + 150, y);
      line(ctx, x + 174, y - 18, x + 174, y + 60, x + 150, y + 78);
      hatch(ctx, x + 150, y - 10, 24, 80, 6);
    };
    for (const [x, y] of [[50, 250], [225, 250], [400, 250], [135, 154], [310, 154], [225, 58]]) box(x, y);
    line(ctx, 20, 330, 590, 330);
  },
  cylinders(ctx) {
    cylinder(ctx, 160, 130, 84, 180, 3);
    cylinder(ctx, 330, 70, 74, 240, 4);
    cylinder(ctx, 486, 170, 62, 140, 2);
    line(ctx, 50, 334, 570, 334);
  },
  browser(ctx) {
    ctx.strokeRect(70, 30, 460, 300);
    line(ctx, 70, 76, 530, 76);
    for (let i = 0; i < 3; i++) circle(ctx, 96 + i * 26, 53, 7, i === 0);
    ctx.strokeRect(190, 42, 310, 22);
    ctx.strokeRect(96, 100, 190, 206);
    hatch(ctx, 96, 100, 190, 120);
    for (let i = 0; i < 4; i++) line(ctx, 312, 112 + i * 24, 500 - (i % 2) * 60, 112 + i * 24);
    ctx.strokeRect(312, 218, 88, 88);
    ctx.strokeRect(414, 218, 88, 88);
    line(ctx, 112, 246, 270, 246);
    line(ctx, 112, 270, 230, 270);
  },
  instruments(ctx) {
    // Pair of compasses
    line(ctx, 220, 70, 130, 320);
    line(ctx, 232, 70, 330, 320);
    line(ctx, 208, 70, 118, 312, 130, 320);
    line(ctx, 244, 70, 344, 312, 330, 320);
    circle(ctx, 226, 56, 22);
    circle(ctx, 226, 56, 8, true);
    line(ctx, 226, 34, 226, 12);
    ctx.beginPath();
    ctx.arc(226, 56, 190, Math.PI * 0.36, Math.PI * 0.62);
    ctx.stroke();
    // Set square and pencil
    line(ctx, 390, 320, 560, 320, 390, 90, 390, 320);
    line(ctx, 418, 292, 505, 292, 418, 174, 418, 292);
    for (let i = 0; i < 14; i++) line(ctx, 396 + i * 11, 320, 396 + i * 11, i % 5 ? 312 : 305);
  },
  tree(ctx) {
    const node = (x: number, y: number, depth: number, spread: number): void => {
      if (depth < 4) {
        for (const s of [-1, 1]) {
          if (depth === 3 && s === 1 && x > 380) continue;
          line(ctx, x, y, x + s * spread, y + 82);
          node(x + s * spread, y + 82, depth + 1, spread / 2);
        }
      }
      ctx.save();
      ctx.globalCompositeOperation = 'destination-out';
      circle(ctx, x, y, 15, true);
      ctx.restore();
      circle(ctx, x, y, 15);
      if (depth % 2 === 0) circle(ctx, x, y, 7, true);
    };
    node(300, 26, 1, 140);
    line(ctx, 60, 330, 540, 330);
    for (let i = 0; i < 9; i++) ctx.strokeRect(84 + i * 48, 286, 48, 34);
  },
  monogram(ctx) {
    circle(ctx, 300, 180, 164);
    circle(ctx, 300, 180, 154);
    circle(ctx, 300, 180, 122);
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * Math.PI * 2;
      const inner = i % 6 ? 143 : 130;
      line(ctx, 300 + Math.cos(a) * inner, 180 + Math.sin(a) * inner, 300 + Math.cos(a) * 154, 180 + Math.sin(a) * 154);
    }
    text(ctx, 'TD', 300, 188, `italic 600 150px ${FONT.serif}`);
    line(ctx, 20, 180, 120, 180);
    line(ctx, 480, 180, 580, 180);
    circle(ctx, 12, 180, 5, true);
    circle(ctx, 588, 180, 5, true);
  },
  laurel(ctx) {
    drawLaurel(ctx, 300, 176, 140);
    text(ctx, '1', 300, 182, `400 170px ${FONT.figures}`);
  },
  terminal(ctx) {
    ctx.strokeRect(60, 30, 480, 270);
    ctx.strokeRect(72, 42, 456, 246);
    line(ctx, 250, 300, 230, 338, 370, 338, 350, 300);
    line(ctx, 104, 96, 138, 120, 104, 144);
    line(ctx, 156, 146, 210, 146);
    for (let i = 0; i < 4; i++) line(ctx, 104, 184 + i * 22, 300 + ((i * 97) % 140), 184 + i * 22);
    hatch(ctx, 440, 60, 70, 210);
  },
  envelope(ctx) {
    ctx.strokeRect(110, 70, 380, 236);
    line(ctx, 110, 70, 300, 212, 490, 70);
    line(ctx, 110, 306, 256, 180);
    line(ctx, 490, 306, 344, 180);
    circle(ctx, 300, 214, 34, true);
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    text(ctx, 'TD', 300, 217, `italic 700 34px ${FONT.serif}`);
    ctx.restore();
    ctx.strokeRect(420, 86, 52, 62);
    hatch(ctx, 420, 86, 52, 62);
  },
};

export const drawPlate = (ctx: Ctx, id: PlateId): void => plates[id](ctx);
export const PLATE_BOX = { width: 600, height: 360 } as const;

// ---------------------------------------------------------------------------
// Diagrams
// ---------------------------------------------------------------------------

/** Clips the line between two node centres to the edges of both boxes. */
export function edgePoints(a: DiagramNode, b: DiagramNode): [number, number, number, number] {
  const ax = a.x + a.w / 2;
  const ay = a.y + a.h / 2;
  const bx = b.x + b.w / 2;
  const by = b.y + b.h / 2;
  const dx = bx - ax;
  const dy = by - ay;
  const reach = (n: DiagramNode): number =>
    Math.min(dx ? (n.w / 2 + 9) / Math.abs(dx) : Infinity, dy ? (n.h / 2 + 9) / Math.abs(dy) : Infinity);
  const ra = reach(a);
  const rb = reach(b);
  return [ax + dx * ra, ay + dy * ra, bx - dx * rb, by - dy * rb];
}

export function drawDiagram(ctx: Ctx, d: Diagram, ink: string, accent: string, soft: string): void {
  const byId = new Map(d.nodes.map((n) => [n.id, n]));
  const head = (x: number, y: number, angle: number): void => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-17, -8);
    ctx.lineTo(-17, 8);
    ctx.fill();
    ctx.restore();
  };
  ctx.lineWidth = 2.5;
  for (const edge of d.edges) {
    const a = byId.get(edge.from);
    const b = byId.get(edge.to);
    if (!a || !b) continue;
    const [x1, y1, x2, y2] = edgePoints(a, b);
    ctx.strokeStyle = ctx.fillStyle = soft;
    ctx.setLineDash(edge.dashed ? [9, 9] : []);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    const angle = Math.atan2(y2 - y1, x2 - x1);
    head(x2, y2, angle);
    if (edge.both) head(x1, y1, angle + Math.PI);
    if (edge.label) text(ctx, edge.label, (x1 + x2) / 2, (y1 + y2) / 2 - 24, `italic 500 32px ${FONT.serif}`);
  }
  ctx.setLineDash([]);
  for (const n of d.nodes) {
    ctx.strokeStyle = n.accent ? accent : ink;
    ctx.lineWidth = n.accent ? 5 : 2.5;
    ctx.strokeRect(n.x, n.y, n.w, n.h);
    ctx.fillStyle = n.accent ? accent : ink;
    const cx = n.x + n.w / 2;
    const cy = n.y + n.h / 2;
    text(ctx, n.label, cx, n.sub ? cy - 17 : cy, `600 39px ${FONT.serif}`);
    if (n.sub) {
      ctx.fillStyle = soft;
      let size = 24;
      do ctx.font = `500 ${size}px ${FONT.sans}`;
      while (ctx.measureText(n.sub).width > n.w - 20 && --size > 12);
      text(ctx, n.sub, cx, cy + 25, ctx.font);
    }
  }
}
