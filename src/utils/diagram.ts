import type { DiagramNode } from '../data/types';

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
