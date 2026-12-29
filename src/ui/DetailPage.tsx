import { useEffect, useRef } from 'react';
import { bookById } from '../data/books';
import { detailById, detailNeighbours, locateDetail } from '../data/details';
import { navigator as library } from '../state/navigator';
import { useLibrary } from '../state/store';
import { CasePage } from './case/CasePage';

/** The sheet that turned towards the visitor, now a page of its own. */
export function DetailPage() {
  const { detailId, phase } = useLibrary();
  const detail = detailId ? detailById(detailId) : undefined;
  const scroller = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!detailId) return;
    scroller.current?.scrollTo(0, 0);
    scroller.current?.focus({ preventScroll: true });
  }, [detailId]);

  if (!detail) return null;
  const bookTitle = bookById(locateDetail(detail.id)?.bookId ?? '')?.title ?? 'the book';

  return (
    <div ref={scroller} className={`detail ${phase === 'DETAIL_TRANSITION' ? 'detail--leaving' : ''}`} role="dialog" aria-modal="true" aria-label={detail.title} tabIndex={-1}>
      <CasePage
        key={detail.id}
        detail={detail}
        back={{ label: `Back to ${bookTitle}`, go: () => library.closeDetail() }}
        {...detailNeighbours(detail.id)}
        onOpen={(id) => library.openDetail(id)}
      />
    </div>
  );
}
