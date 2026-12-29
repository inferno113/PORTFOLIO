import { useEffect, type RefObject } from 'react';

/**
 * Brings elements marked `data-reveal` in as they are scrolled to, once each.
 * How they arrive is up to the stylesheet, which shows them at once to anyone
 * who prefers less motion.
 */
export function useReveal(scope: RefObject<HTMLElement | null>, key: unknown): void {
  useEffect(() => {
    const root = scope.current;
    if (!root) return;
    const watch = new IntersectionObserver(
      (entries) => {
        for (const { isIntersecting, target } of entries) {
          if (!isIntersecting) continue;
          target.setAttribute('data-reveal', 'in');
          watch.unobserve(target);
        }
      },
      { rootMargin: '0px 0px -10% 0px', threshold: 0.08 },
    );
    for (const element of root.querySelectorAll('[data-reveal]')) watch.observe(element);
    return () => watch.disconnect();
  }, [scope, key]);
}
