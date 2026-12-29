import { useId } from 'react';
import type { Diagram } from '../data/types';
import { edgePoints } from '../world/textures/plates';

/** SVG version of a diagram, for detail pages and the flat edition. */
export function DiagramView({ diagram }: { diagram: Diagram }) {
  const id = useId();
  const nodes = new Map(diagram.nodes.map((n) => [n.id, n]));
  return (
    <svg className="diagram" viewBox={`0 0 ${diagram.width} ${diagram.height}`} role="img" aria-label={diagram.alt}>
      <marker id={id} viewBox="0 0 18 16" refX="17" refY="8" markerWidth="17" markerHeight="15" markerUnits="userSpaceOnUse" orient="auto-start-reverse">
        <path d="M0 0 18 8 0 16Z" fill="currentColor" />
      </marker>
      {diagram.edges.map((edge) => {
        const a = nodes.get(edge.from);
        const b = nodes.get(edge.to);
        if (!a || !b) return null;
        const [x1, y1, x2, y2] = edgePoints(a, b);
        return (
          <g key={`${edge.from}-${edge.to}`} className="diagram__edge">
            <line x1={x1} y1={y1} x2={x2} y2={y2} strokeDasharray={edge.dashed ? '9 9' : undefined} markerEnd={`url(#${id})`} markerStart={edge.both ? `url(#${id})` : undefined} />
            {edge.label && (
              <text x={(x1 + x2) / 2} y={(y1 + y2) / 2 - 16}>
                {edge.label}
              </text>
            )}
          </g>
        );
      })}
      {diagram.nodes.map((n) => (
        <g key={n.id} className={`diagram__node ${n.accent ? 'diagram__node--accent' : ''}`}>
          <rect x={n.x} y={n.y} width={n.w} height={n.h} />
          <text className="diagram__label" x={n.x + n.w / 2} y={n.y + n.h / 2 + (n.sub ? -4 : 12)}>
            {n.label}
          </text>
          {n.sub && (
            <text className="diagram__sub" x={n.x + n.w / 2} y={n.y + n.h / 2 + 33} fontSize={Math.min(24, (n.w - 20) / (n.sub.length * 0.54))}>
              {n.sub}
            </text>
          )}
        </g>
      ))}
    </svg>
  );
}
