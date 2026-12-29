import { useEffect, useRef } from 'react';
import { damp } from '../../utils/math';

const MOTES = Array.from({ length: 16 }, (_, i) => ({
  left: `${(i * 37 + 11) % 100}%`,
  top: `${(i * 53 + 23) % 100}%`,
  animationDuration: `${14 + ((i * 7) % 12)}s`,
  animationDelay: `${-((i * 5) % 17)}s`,
  scale: String(0.5 + ((i * 3) % 5) / 5),
}));

/**
 * The library around a page: the same room as behind the desk, out of focus,
 * with dust in the air and a reading light that follows the cursor.
 */
export function Atmosphere() {
  const light = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = light.current;
    if (!element || !matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches) return;
    const at = { x: innerWidth * 0.3, y: innerHeight * 0.3 };
    const goal = { ...at };
    let frame = 0;
    let last = 0;
    const follow = (now: number): void => {
      const k = damp(9, Math.min(0.05, (now - last) / 1000));
      last = now;
      at.x += (goal.x - at.x) * k;
      at.y += (goal.y - at.y) * k;
      element.style.transform = `translate(${at.x}px, ${at.y}px)`;
      // At rest nothing runs.
      frame = Math.hypot(goal.x - at.x, goal.y - at.y) > 0.5 ? requestAnimationFrame(follow) : 0;
    };
    const move = (event: PointerEvent): void => {
      if (event.pointerType !== 'mouse') return;
      goal.x = event.clientX;
      goal.y = event.clientY;
      element.style.opacity = '1';
      if (frame) return;
      last = performance.now();
      frame = requestAnimationFrame(follow);
    };
    addEventListener('pointermove', move, { passive: true });
    return () => {
      removeEventListener('pointermove', move);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div className="air" aria-hidden="true">
      <div className="air__room" style={{ backgroundImage: 'url(./scene/room.webp)' }} />
      <div className="air__shade" />
      <div className="air__dust">
        {MOTES.map((style, i) => (
          <i key={i} style={style} />
        ))}
      </div>
      <div ref={light} className="air__light" />
    </div>
  );
}
