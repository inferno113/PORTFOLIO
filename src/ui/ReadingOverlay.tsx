import { bookById } from '../data/books';
import { actionsOf } from '../data/types';
import { navigator as library } from '../state/navigator';
import { setState, useLibrary } from '../state/store';
import { ActionLink } from './ActionLink';
import { Arrow } from './Arrow';
import { BlockView } from './BlockView';

/**
 * Controls around the open book. Links printed on the paper get a transparent
 * but real link or button placed exactly over them, so they can be focused,
 * middle-clicked and read out like any other.
 */
export function ReadingOverlay() {
  const { phase, bookId, spread, hotspots, textView, singlePage, side } = useLibrary();
  const book = bookId ? bookById(bookId) : undefined;
  const active = phase === 'READING_MODE' || phase === 'PAGE_TURNING';
  if (!book || !active) return null;

  const content = book.spreads[spread];
  const links = { left: actionsOf(content.left), right: actionsOf(content.right) };
  const atStart = spread === 0 && (!singlePage || side === 'left');
  const atEnd = spread === book.spreads.length - 1 && (!singlePage || side === 'right');

  return (
    <section className={`reading ${textView ? 'reading--text' : ''}`} aria-label={`${book.title}, open`}>
      {!textView &&
        hotspots.map(({ key, ...box }) => {
          const [page, index] = key.split('-');
          const action = links[page as 'left' | 'right'][Number(index)];
          return action ? (
            <ActionLink key={key} action={action} className="hotspot" style={box}>
              <span className="visually-hidden">{action.label}</span>
            </ActionLink>
          ) : null;
        })}

      <div className={textView ? 'textview' : 'visually-hidden'} role={textView ? 'dialog' : undefined} aria-label={textView ? 'Page text' : undefined}>
        <article className="paper-sheet" aria-live="polite">
          <h2 className="visually-hidden">{content.title}</h2>
          <BlockView blocks={content.left.blocks} showActions={textView} />
          <hr />
          <BlockView blocks={content.right.blocks} showActions={textView} />
        </article>
      </div>

      <div className="reading__controls">
        <button type="button" className="round" onClick={() => library.turn(-1)} disabled={atStart} aria-label="Previous page">
          <Arrow back />
        </button>
        <div className="reading__place">
          <strong>{content.title}</strong>
          <span>
            {spread + 1} of {book.spreads.length}
          </span>
        </div>
        <button type="button" className="round" onClick={() => library.turn(1)} disabled={atEnd} aria-label="Next page">
          <Arrow />
        </button>
      </div>
      <div className="reading__side">
        <button type="button" className="textual" onClick={() => setState({ textView: !textView })} aria-pressed={textView}>
          {textView ? 'Back to the page' : 'Read as text'}
        </button>
        <button type="button" className="textual" onClick={() => library.toLibrary()}>
          Close the book
        </button>
      </div>
    </section>
  );
}
