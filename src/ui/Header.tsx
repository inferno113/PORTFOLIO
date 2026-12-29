import { audio } from '../audio/audio';
import { books } from '../data/books';
import { profile } from '../data/profile';
import { navigator as library } from '../state/navigator';
import { setState, useLibrary } from '../state/store';

export function Header() {
  const { phase, muted, activeIndex, pulled, bookId } = useLibrary();
  if (phase === 'LOADING' || phase === 'DETAIL_TRANSITION' || phase === 'DETAIL_VIEW') return null;

  const toggleSound = () => {
    audio.setEnabled(muted);
    setState({ muted: !muted });
  };

  return (
    <header className="header">
      <button type="button" className="header__name" onClick={() => library.toLibrary()} aria-label={`${profile.name}, back to the library`}>
        {profile.name}
      </button>
      <nav className="header__nav" aria-label="Books">
        {books.map((book, i) => {
          const current = bookId ? bookId === book.id : pulled && i === activeIndex;
          return (
            <button key={book.id} type="button" aria-current={current ? 'true' : undefined} onClick={() => library.read(book.id)}>
              {book.category}
            </button>
          );
        })}
      </nav>
      <div className="header__tools">
        <button type="button" onClick={toggleSound} aria-pressed={!muted}>
          {muted ? 'Sound off' : 'Sound on'}
        </button>
        <button type="button" onClick={() => setState({ plainEdition: true })}>
          Plain edition
        </button>
      </div>
    </header>
  );
}
