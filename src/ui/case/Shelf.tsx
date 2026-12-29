import { useState, type CSSProperties } from 'react';

/** Cloth and leather for the spines, taken in turn. */
const BINDINGS = ['#6d1a24', '#1f4a37', '#1c3a6e', '#6a3a1a', '#4a4136', '#5e4417', '#3a2550', '#1a424d'];

/** The stack as books on a shelf. Pull one out to read what it does in this project. */
export function Shelf({ books }: { books: { name: string; role?: string }[] }) {
  const [out, setOut] = useState(0);
  return (
    <div className="shelf">
      <ul>
        {books.map(({ name, role }, i) => (
          <li key={name}>
            <button
              type="button"
              className="shelf__spine"
              style={{ '--binding': BINDINGS[(i * 3) % BINDINGS.length], '--tall': String(0.84 + ((i * 7 + name.length) % 5) * 0.04) } as CSSProperties}
              aria-pressed={i === out}
              onClick={() => setOut(i)}
              onPointerEnter={(event) => event.pointerType === 'mouse' && setOut(i)}
              onFocus={() => setOut(i)}
            >
              <span>{name}</span>
              {role && <span className="visually-hidden">: {role}</span>}
            </button>
          </li>
        ))}
      </ul>
      <p className="shelf__label" key={out} aria-hidden="true">
        <strong>{books[out].name}</strong>
        {books[out].role && <span>{books[out].role}</span>}
      </p>
    </div>
  );
}
