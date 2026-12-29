import type { CSSProperties } from 'react';
import { books } from '../data/books';
import { profile } from '../data/profile';
import { navigator as library } from '../state/navigator';
import { useLibrary } from '../state/store';
import { ActionLink } from './ActionLink';
import { Arrow } from './Arrow';

/** Everything typeset around the row: the opening lines, and a caption under the chosen book. */
export function ShelfOverlay() {
  const { phase, activeIndex, pulled, anchor, noteLinks } = useLibrary();
  const browsing = phase === 'LIBRARY_IDLE';
  const book = browsing && pulled ? books[activeIndex] : undefined;
  const { heading, supporting, hint, touchHint } = profile.landing;

  return (
    <>
      <section className={`intro ${browsing ? 'is-shown' : ''}`} inert={!browsing} aria-label="Introduction">
        <img className="intro__photo" src={profile.photo} alt={`Portrait of ${profile.name}`} />
        <h1>
          {heading.map((line) => (
            <span key={line}>{line}</span>
          ))}
        </h1>
        <p className="intro__text">{supporting}</p>
        <p className="intro__role">{profile.role}</p>
      </section>

      <section className={`row ${browsing ? 'is-shown' : ''}`} inert={!browsing} aria-label="Books">
        <button type="button" className="round row__back" onClick={() => library.stepBook(-1)} disabled={pulled && activeIndex === 0} aria-label="Previous book">
          <Arrow back />
        </button>
        <button type="button" className="round row__next" onClick={() => library.stepBook(1)} disabled={pulled && activeIndex === books.length - 1} aria-label="Next book">
          <Arrow />
        </button>
        {!pulled && (
          <p className="row__hint">
            <span className="for-mouse">{hint}</span>
            <span className="for-touch">{touchHint}</span>
          </p>
        )}
        {/* Real links laid over the ones written on the card. */}
        {noteLinks.map(({ label, url, left, top, width, height }) => (
          <ActionLink
            key={label}
            className="note-link"
            action={{ kind: 'href', label, url }}
            style={{ left: `${left * 100}%`, top: `${top * 100}%`, width: `${width * 100}%`, height: `${height * 100}%` }}
          >
            <span className="visually-hidden">{label}</span>
          </ActionLink>
        ))}
        <div aria-live="polite">
          {book && (
            <div className="caption" data-caption style={{ '--x': anchor.x, '--y': anchor.y } as CSSProperties}>
              <div key={book.id} className="caption__entry">
                <p className="caption__category">
                  Book {book.numeral} · {book.category}
                </p>
                <h2>{book.title}</h2>
                <p className="caption__description">{book.description}</p>
              </div>
              <button id="read-book" type="button" className="button" onClick={() => library.read(book.id)}>
                Read<span className="visually-hidden"> {book.title}</span>
              </button>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
