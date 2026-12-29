import { useEffect, useState } from 'react';
import { books } from '../data/books';
import { detailById } from '../data/details';
import { profile } from '../data/profile';
import type { Action } from '../data/types';
import { setState, useLibrary } from '../state/store';
import { BlockView } from './BlockView';
import { DetailArticle } from './DetailPage';

/**
 * The complete portfolio without 3D: shown when WebGL is unavailable, or when
 * a visitor asks for it. It reads from the same data as the books.
 */
export function FlatEdition() {
  const canReturn = useLibrary((s) => s.webgl);
  const [detailId, setDetailId] = useState<string | null>(null);
  const detail = detailId ? detailById(detailId) : undefined;

  useEffect(() => {
    if (detailId) scrollTo(0, 0);
  }, [detailId]);

  if (detail) {
    return (
      <main className="flat">
        <div className="detail__bar">
          <button type="button" className="textual textual--ink" onClick={() => setDetailId(null)}>
            ← Back to all books
          </button>
        </div>
        <DetailArticle detail={detail} />
      </main>
    );
  }

  const followIn = (bookId: string) => (action: Exclude<Action, { kind: 'href' }>) => {
    if (action.kind === 'detail') setDetailId(action.id);
    else document.getElementById(`${bookId}-${action.spread}`)?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <main className="flat">
      <header className="flat__head">
        <img className="flat__photo" src={profile.photo} alt={`Portrait of ${profile.name}`} />
        <h1>{profile.name}</h1>
        <p className="lead lead--large">{profile.landing.heading.join(' ')}</p>
        <p>{profile.role}</p>
        <nav aria-label="Books">
          {books.map((book) => (
            <button key={book.id} type="button" className="textual textual--ink" onClick={() => document.getElementById(book.id)?.scrollIntoView()}>
              {book.title}
            </button>
          ))}
        </nav>
        {canReturn && (
          <button type="button" className="button button--paper" onClick={() => setState({ plainEdition: false })}>
            Enter the 3D library
          </button>
        )}
      </header>
      {books.map((book) => (
        <section key={book.id} id={book.id} className="flat__book" style={{ borderColor: book.cover.cloth }}>
          <h2>
            <span>{book.numeral}</span> {book.title}
          </h2>
          {book.spreads.map((spread, i) => (
            <div key={spread.title} id={`${book.id}-${i}`} className="flat__spread">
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
