import { useEffect, useRef } from 'react';
import { SCROLL } from '../config/scene';
import { books } from '../data/books';
import { navigator as library } from '../state/navigator';
import { getState, isInteractive, setState } from '../state/store';
import type { World } from '../world/World';

/** Hosts the 3D canvas and translates raw input into visitor intents. */
export function Stage() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let world: World | null = null;
    let cancelled = false;

    // The 3D engine is loaded separately, so the loading screen appears at once.
    void (async () => {
      try {
        const { World } = await import('../world/World');
        if (cancelled) return;
        world = new World(canvas);
        if (import.meta.env.DEV) Object.assign(window, { __world: world });
        await world.load();
        if (cancelled) return;
        library.attach(world);
        world.enter();
        await library.restore();
      } catch (error) {
        if (cancelled) return;
        console.warn('3D is unavailable here; showing the flat edition.', error);
        setState({ webgl: false });
      }
    })();

    const removeInput = bindInput(canvas, () => world);
    return () => {
      cancelled = true;
      removeInput();
      library.detach();
      world?.dispose();
      // Anyone returning from the flat edition starts from a tidy row.
      setState({ phase: 'LOADING', loadProgress: 0, pulled: false, bookId: null, spread: 0, detailId: null, textView: false, hotspots: [] });
    };
  }, []);

  return <canvas ref={ref} className="stage" aria-hidden="true" />;
}

function bindInput(canvas: HTMLCanvasElement, getWorld: () => World | null): () => void {
  const listeners = new AbortController();
  const { signal } = listeners;

  // --- Wheel: one push, one book ---------------------------------------------
  // A trackpad keeps sending ever smaller events long after the fingers lift.
  // Once a push has moved a book, the rest of it is ignored until the wheel
  // pauses, a clearly stronger push arrives, or it turns out to be a notched
  // mouse wheel, which sends equal steps.
  let travel = 0;
  let armed = true;
  let ebb = 0;
  let lastSize = 0;
  let lastEvent = 0;
  let steppedAt = 0;
  addEventListener(
    'wheel',
    (event) => {
      if (getState().phase !== 'LIBRARY_IDLE') return;
      // When it happened, not when it was handled: a busy moment must not make one push look like two.
      const now = event.timeStamp;
      const delta = Math.abs(event.deltaY) >= Math.abs(event.deltaX) ? event.deltaY : event.deltaX;
      const size = Math.abs(delta);
      const paused = now - lastEvent > SCROLL.pauseMs;
      const settled = now - steppedAt > SCROLL.lockMs;
      const pushedAgain = size > ebb * 2.2 + 12;
      const notched = size >= 80 && Math.abs(size - lastSize) < 1;
      if (!armed && settled && (paused || pushedAgain || notched)) armed = true;
      if (paused) travel = 0;
      ebb = armed ? size : Math.min(ebb, size);
      lastSize = size;
      lastEvent = now;
      if (!armed) return;
      travel += delta;
      if (Math.abs(travel) < SCROLL.threshold) return;
      library.stepBook(Math.sign(travel));
      travel = 0;
      armed = false;
      steppedAt = now;
    },
    { passive: true, signal },
  );
  // --- Pointer: light, hover, tap and swipe ----------------------------------
  let start: { x: number; y: number; time: number; stepped: boolean } | null = null;
  addEventListener(
    'pointerdown',
    (event) => {
      const world = getWorld();
      if (!isInteractive(getState().phase)) world?.hurry();
      start = event.target === canvas ? { x: event.clientX, y: event.clientY, time: performance.now(), stepped: false } : null;
      if (event.pointerType !== 'mouse') world?.pointerMove(event.clientX, event.clientY, true, 'scene');
    },
    { signal },
  );
  addEventListener(
    'pointermove',
    (event) => {
      const touch = event.pointerType !== 'mouse';
      const caption = event.target instanceof Element && event.target.closest('[data-caption]') !== null;
      getWorld()?.pointerMove(event.clientX, event.clientY, touch, event.target === canvas ? 'scene' : caption ? 'caption' : 'interface');
      if (!touch || !start || getState().phase !== 'LIBRARY_IDLE') return;
      const dx = event.clientX - start.x;
      // One swipe, one book; only a long drag carries on to the next.
      if (Math.abs(dx) > (start.stepped ? SCROLL.swipeAgainPx : SCROLL.swipePx)) {
        library.stepBook(dx < 0 ? 1 : -1);
        start = { ...start, x: event.clientX, stepped: true };
      }
    },
    { signal },
  );
  addEventListener(
    'pointerup',
    (event) => {
      if (!start) return;
      const { x, y, time, stepped } = start;
      start = null;
      const dx = event.clientX - x;
      const dy = event.clientY - y;
      const { phase } = getState();
      if (phase === 'READING_MODE') {
        // A quick flick turns the page; a slow drag only moves the light.
        const flick = event.pointerType !== 'mouse' && performance.now() - time < 420;
        if (flick && Math.abs(dx) > SCROLL.swipePx && Math.abs(dx) > Math.abs(dy)) library.turn(dx < 0 ? 1 : -1);
        return;
      }
      if (stepped || Math.hypot(dx, dy) > 10) return;
      if (phase !== 'LIBRARY_IDLE') return;
      // First press slides a book out; pressing it again opens it.
      const index = getWorld()?.bookAt(event.clientX, event.clientY) ?? -1;
      const { activeIndex, pulled } = getState();
      if (index < 0) library.release();
      else if (pulled && index === activeIndex) library.read(books[index].id);
      else library.choose(index);
    },
    { signal },
  );
  document.documentElement.addEventListener('pointerleave', () => getWorld()?.pointerLeave(), { signal });

  // --- Keyboard --------------------------------------------------------------
  addEventListener(
    'keydown',
    (event) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      const { phase, activeIndex, pulled, textView } = getState();
      const onControl = event.target instanceof Element && event.target.closest('a, button') !== null;
      switch (event.key) {
        case 'ArrowRight':
        case 'ArrowLeft': {
          const delta = event.key === 'ArrowRight' ? 1 : -1;
          if (phase === 'LIBRARY_IDLE') library.stepBook(delta);
          else if (phase === 'READING_MODE' && !event.repeat) library.turn(delta);
          break;
        }
        case 'Enter':
          if (phase !== 'LIBRARY_IDLE' || onControl) break;
          if (pulled) library.read(books[activeIndex].id);
          else library.choose(activeIndex);
          break;
        case 'Escape':
          if (textView) setState({ textView: false });
          else if (phase === 'DETAIL_VIEW') library.closeDetail();
          else if (phase === 'READING_MODE') library.toLibrary();
          else library.release();
          break;
      }
    },
    { signal },
  );

  return () => listeners.abort();
}
