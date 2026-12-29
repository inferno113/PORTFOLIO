import { useEffect, useId, useRef, useState, type CSSProperties } from 'react';
import type { SystemMap } from '../../data/types';
import { edgePoints } from '../../utils/diagram';
import { Arrow } from '../Arrow';
import { keepInView } from './keepInView';

const STEP_MS = 4600;

/**
 * A system laid out on the leather. Every part explains itself when chosen, and
 * a journey sends a light from part to part, one step at a time.
 */
export function SystemMapView({ map }: { map: SystemMap }) {
  const { nodes, edges, about, flows, width, height, alt } = map;
  const [flow, setFlow] = useState<number | null>(null);
  const [step, setStep] = useState(0);
  const [part, setPart] = useState((nodes.find((n) => n.accent) ?? nodes[0]).id);
  const [playing, setPlaying] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const touched = useRef(false);
  const marker = useId();

  const byId = new Map(nodes.map((n) => [n.id, n]));
  const steps = flow === null ? [] : flows[flow].steps;
  const current = steps[step];
  const here = current?.at ?? part;
  const before = step > 0 ? steps[step - 1]?.at : undefined;
  const visited = new Set(steps.slice(0, step).map((s) => s.at));

  const begin = (index: number | null): void => {
    touched.current = true;
    setFlow(index);
    setStep(0);
    setPlaying(index !== null && steady());
  };
  const goTo = (index: number): void => {
    touched.current = true;
    setPlaying(false);
    setStep(index);
  };

  useEffect(() => {
    if (!playing) return;
    if (step >= steps.length - 1) {
      setPlaying(false);
      return;
    }
    const timer = setTimeout(() => setStep(step + 1), STEP_MS);
    return () => clearTimeout(timer);
  }, [playing, step, steps.length]);

  // The first journey sets off by itself when the map is first seen, unless the visitor got there first.
  useEffect(() => {
    const element = root.current;
    if (!element || !flows.length || !steady()) return;
    const watch = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        watch.disconnect();
        if (touched.current) return;
        setFlow(0);
        setPlaying(true);
      },
      { threshold: 0.55 },
    );
    watch.observe(element);
    return () => watch.disconnect();
  }, [flows.length]);

  // On a phone the map is wider than the screen, and follows the journey.
  useEffect(() => keepInView(strip.current, strip.current?.querySelector('.is-here')), [here]);

  const from = before ? byId.get(before) : undefined;
  const to = byId.get(here);
  const spark = current && from && to && from !== to ? edgePoints(from, to) : null;

  return (
    <div className="map" ref={root}>
      <div className="map__journeys" role="group" aria-label="What to look at">
        <button type="button" aria-pressed={flow === null} onClick={() => begin(null)}>
          The parts
        </button>
        {flows.map(({ label }, i) => (
          <button key={label} type="button" aria-pressed={flow === i} onClick={() => begin(i)}>
            {label}
          </button>
        ))}
      </div>

      <div className="map__scroll mat" ref={strip}>
        <div className={`map__mat ${current ? 'is-travelling' : ''}`} style={{ aspectRatio: `${width} / ${height}` }} role="group" aria-label={alt}>
          <svg viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
            <marker id={marker} viewBox="0 0 18 16" refX="16" refY="8" markerWidth="15" markerHeight="13" markerUnits="userSpaceOnUse" orient="auto-start-reverse">
              <path d="M0 0 18 8 0 16Z" fill="context-stroke" />
            </marker>
            {edges.map((edge) => {
              const [a, b] = [byId.get(edge.from), byId.get(edge.to)];
              if (!a || !b) return null;
              const [x1, y1, x2, y2] = edgePoints(a, b);
              const lit = before && ((edge.from === before && edge.to === here) || (edge.to === before && edge.from === here));
              return (
                <g key={`${edge.from}-${edge.to}`} className={`map__edge ${lit ? 'is-lit' : ''}`}>
                  <line x1={x1} y1={y1} x2={x2} y2={y2} strokeDasharray={edge.dashed ? '4 9' : undefined} markerEnd={`url(#${marker})`} markerStart={edge.both ? `url(#${marker})` : undefined} />
                  {edge.label && (
                    <text x={(x1 + x2) / 2} y={(y1 + y2) / 2 - 12}>
                      {edge.label}
                    </text>
                  )}
                </g>
              );
            })}
            {spark && (
              <circle
                key={`${flow}-${step}`}
                className="map__spark"
                r="9"
                style={{ '--x1': `${spark[0]}px`, '--y1': `${spark[1]}px`, '--x2': `${spark[2]}px`, '--y2': `${spark[3]}px` } as CSSProperties}
              />
            )}
          </svg>
          {nodes.map((n) => (
            <button
              key={n.id}
              type="button"
              className={`map__node ${n.accent ? 'map__node--accent' : ''} ${here === n.id ? 'is-here' : ''} ${visited.has(n.id) ? 'is-visited' : ''}`}
              style={{ left: pc(n.x, width), top: pc(n.y, height), width: pc(n.w, width), height: pc(n.h, height) }}
              aria-pressed={here === n.id}
              onClick={() => {
                begin(null);
                setPart(n.id);
              }}
            >
              <strong>{n.label}</strong>
              {n.sub && <span>{n.sub}</span>}
            </button>
          ))}
        </div>
      </div>

      <div className="map__card">
        <div className="map__text" key={`${flow}-${step}-${here}`} aria-live={playing ? 'off' : 'polite'}>
          <p className="kicker">{current ? `Step ${step + 1} of ${steps.length} · ${to?.label}` : 'One part'}</p>
          <h3>{current ? current.title : to?.label}</h3>
          <p>{current ? current.text : about[here]}</p>
          {current?.code && <code>{current.code}</code>}
        </div>
        {current ? (
          <div className="map__controls">
            <button type="button" className="round" onClick={() => goTo(step - 1)} disabled={step === 0} aria-label="Previous step">
              <Arrow back />
            </button>
            <button
              type="button"
              className="round"
              onClick={() => {
                touched.current = true;
                if (!playing && step === steps.length - 1) setStep(0);
                setPlaying(!playing);
              }}
              aria-label={playing ? 'Pause' : 'Play'}
            >
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                <path d={playing ? 'M8 5v14M16 5v14' : 'M8 5l11 7-11 7Z'} fill={playing ? 'none' : 'currentColor'} stroke="currentColor" strokeWidth={playing ? 3 : 1} />
              </svg>
            </button>
            <button type="button" className="round" onClick={() => goTo(step + 1)} disabled={step === steps.length - 1} aria-label="Next step">
              <Arrow />
            </button>
            <ol className="map__steps">
              {steps.map((s, i) => (
                <li key={s.title}>
                  <button type="button" className={i < step ? 'is-past' : ''} aria-current={i === step ? 'step' : undefined} aria-label={`Step ${i + 1}: ${s.title}`} onClick={() => goTo(i)} />
                </li>
              ))}
            </ol>
          </div>
        ) : (
          <p className="map__hint">{flows.length ? 'Choose any part on the map, or follow a journey above.' : 'Choose any part on the map.'}</p>
        )}
      </div>
    </div>
  );
}

const pc = (value: number, whole: number): string => `${(value / whole) * 100}%`;
const steady = (): boolean => matchMedia('(prefers-reduced-motion: no-preference)').matches;
