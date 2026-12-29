import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { books } from '../data/books';
import { detailById, detailNeighbours } from '../data/details';
import { profile } from '../data/profile';
import type { Action } from '../data/types';
import { setState, useLibrary } from '../state/store';
import { BlockView } from './BlockView';
import { Atmosphere } from './case/Atmosphere';
import { CasePage } from './case/CasePage';
import { useReveal } from './case/useReveal';

/**
 * The complete portfolio without 3D: shown when WebGL is unavailable, or when
 * a visitor asks for it. It reads from the same data as the books, and stands
 * in the same room.
 */
export function FlatEdition() {
  const [detailId, setDetailId] = useState<string | null>(null);
  /** Where the visitor was in the list, to bring them back to it. */
  const place = useRef(0);
  const detail = detailId ? detailById(detailId) : undefined;

  const open = (id: string): void => {
    if (!detailId) place.current = scrollY;
    setDetailId(id);
  };
  useEffect(() => {
    scrollTo({ top: detailId ? 0 : place.current, behavior: 'instant' });
  }, [detailId]);

  if (detail) {
    return (
      <main className="flat">
        <CasePage key={detail.id} detail={detail} back={{ label: 'Back to all books', go: () => setDetailId(null) }} {...detailNeighbours(detail.id)} onOpen={open} />
      </main>
    );
  }
  return <Books onOpen={open} />;
}

function Books({ onOpen }: { onOpen: (id: string) => void }) {
  const canReturn = useLibrary((s) => s.webgl);
  const root = useRef<HTMLElement>(null);
  useReveal(root, null);

  const goTo = (id: string): void => {
    const smooth = matchMedia('(prefers-reduced-motion: no-preference)').matches;
    document.getElementById(id)?.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto' });
  };
  const followIn = (bookId: string) => (action: Exclude<Action, { kind: 'href' }>) => {
    if (action.kind === 'detail') onOpen(action.id);
    else goTo(`${bookId}-${action.spread}`);
  };

  return (
    <main ref={root} className="flat case">
      <Atmosphere />
      <header className="flat__head">
        <img className="flat__photo" src={profile.photo} alt={`Portrait of ${profile.name}`} />
        <div>
          <p className="kicker">{profile.role}</p>
          <h1>{profile.name}</h1>
          <p className="lead lead--large">{profile.landing.heading.join(' ')}</p>
          {canReturn && (
            <button type="button" className="button" onClick={() => setState({ plainEdition: false })}>
              Enter the 3D library
            </button>
          )}
        </div>
      </header>
      <nav className="flat__row" aria-label="Books">
        {books.map((book) => (
          <button key={book.id} type="button" style={{ '--binding': book.cover.cloth } as CSSProperties} onClick={() => goTo(book.id)}>
            <i>{book.numeral}</i>
            <span>{book.title}</span>
          </button>
        ))}
      </nav>
      {books.map((book) => (
        <section key={book.id} id={book.id} className="flat__book" style={{ '--cloth': book.cover.cloth } as CSSProperties}>
          <h2 data-reveal="">
            <span>{book.numeral}</span> {book.title}
          </h2>
          {book.spreads.map((spread, i) => (
            <div key={spread.title} id={`${book.id}-${i}`} className="flat__spread mat" data-reveal="">
              <div>
                <BlockView blocks={spread.left.blocks} onFollow={followIn(book.id)} />
              </div>
              <div>
                <BlockView blocks={spread.right.blocks} onFollow={followIn(book.id)} />
              </div>
            </div>
          ))}
        </section>
      ))}
    </main>
  );
}
