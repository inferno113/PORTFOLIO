/**
 * Slides a sideways-scrolling strip so that one of its parts sits in the middle.
 * Unlike scrollIntoView it never moves the page. Does nothing where everything fits.
 */
export function keepInView(strip: HTMLElement | null, part: Element | null | undefined): void {
  if (!strip || !part || strip.scrollWidth <= strip.clientWidth) return;
  const [outer, inner] = [strip.getBoundingClientRect(), part.getBoundingClientRect()];
  const smooth = matchMedia('(prefers-reduced-motion: no-preference)').matches;
  strip.scrollBy({ left: inner.left + inner.width / 2 - outer.left - outer.width / 2, behavior: smooth ? 'smooth' : 'auto' });
}
