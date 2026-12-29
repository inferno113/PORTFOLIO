import { bookById } from '../data/books';
import { detailById, locateDetail } from '../data/details';

/**
 * Hash routes, so the site works on any static host without rewrites:
 *   #/                       the library
 *   #/workshop/2             a book, open at spread 2 (1-based)
 *   #/workshop/2/saksham     a detail page reached from that spread
 */
export interface Route {
  bookId: string | null;
  spread: number;
  detailId: string | null;
}

export const LIBRARY: Route = { bookId: null, spread: 0, detailId: null };

/** Parses untrusted input: unknown ids fall back to the nearest valid place. */
export function parseRoute(hash: string): Route {
  const [bookId = '', spreadText = '', detailId = ''] = hash.replace(/^#?\/?/, '').split('/');
  const book = bookById(bookId);
  if (!book) return LIBRARY;
  const requested = Number.parseInt(spreadText, 10);
  const spread = Number.isFinite(requested) ? Math.min(Math.max(requested - 1, 0), book.spreads.length - 1) : 0;
  if (detailById(detailId)) {
    const location = locateDetail(detailId);
    if (location?.bookId === book.id) return { bookId: book.id, spread: location.spread, detailId };
  }
  return { bookId: book.id, spread, detailId: null };
}

export function formatRoute(route: Route): string {
  if (!route.bookId) return '#/';
  const base = `#/${route.bookId}/${route.spread + 1}`;
  return route.detailId ? `${base}/${route.detailId}` : base;
}

export const sameRoute = (a: Route, b: Route): boolean =>
  a.bookId === b.bookId && a.spread === b.spread && a.detailId === b.detailId;
