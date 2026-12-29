import { useEffect, useRef, useState, type PointerEvent } from 'react';
import type { Screen } from '../../data/types';

interface Props {
  screens: Screen[];
  /** Lines typed out instead, for work that has no pictures to show. */
  terminal?: string[];
  /** Shown in the browser's address bar. */
  address?: string;
}

/** The project running on a laptop. The lid opens as the page arrives, and the whole thing leans towards the cursor. */
export function Laptop({ screens, terminal, address }: Props) {
  const [shown, setShown] = useState(0);
  const body = useRef<HTMLDivElement>(null);

  const lean = (event: PointerEvent<HTMLDivElement>): void => {
    if (event.pointerType !== 'mouse' || !body.current) return;
    const { left, top, width, height } = event.currentTarget.getBoundingClientRect();
    body.current.style.setProperty('--lean-x', String((event.clientX - left) / width - 0.5));
    body.current.style.setProperty('--lean-y', String((event.clientY - top) / height - 0.5));
  };
  const settle = (): void => {
    body.current?.style.setProperty('--lean-x', '0');
    body.current?.style.setProperty('--lean-y', '0');
  };

  return (
    <div className="laptop" onPointerMove={lean} onPointerLeave={settle}>
      <div className="laptop__stage">
        <div className="laptop__body" ref={body}>
          <div className="laptop__lid">
            <div className="laptop__screen">
              <p className="laptop__address" aria-hidden="true">
                <i />
                <i />
                <i />
                {address && <span>{address}</span>}
              </p>
              <div className="laptop__view">
                {terminal ? (
                  <Typed lines={terminal} />
                ) : (
                  screens.map((screen, i) => (
                    <img key={screen.src} src={screen.src} alt={screen.alt} className={i === shown ? 'is-shown' : ''} aria-hidden={i !== shown} width="1280" height="800" decoding="async" />
                  ))
                )}
              </div>
              <div className="laptop__glare" />
            </div>
          </div>
          <div className="laptop__deck" />
        </div>
        <div className="laptop__shadow" />
      </div>
      {screens.length > 1 && (
        <div className="laptop__tabs" role="group" aria-label="Screens">
          {screens.map((screen, i) => (
            <button key={screen.src} type="button" aria-pressed={i === shown} onClick={() => setShown(i)}>
              {screen.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

const TYPE_MS = 42;

/** A terminal that types itself out once. The text is all there for screen readers from the start. */
function Typed({ lines }: { lines: string[] }) {
  const all = lines.join('\n');
  const [count, setCount] = useState(() => (matchMedia('(prefers-reduced-motion: no-preference)').matches ? 0 : all.length));
  useEffect(() => {
    if (count >= all.length) return;
    // Commands are typed; what a command prints arrives a line at a time.
    const line = all.slice(0, count).split('\n').length - 1;
    const typed = lines[line].startsWith('$');
    const end = typed ? count + 1 : all.indexOf('\n', count) + 1 || all.length;
    const pause = count === 0 ? 1100 : all[count - 1] === '\n' ? (typed ? 620 : 420) : TYPE_MS;
    const timer = setTimeout(() => setCount(end), pause);
    return () => clearTimeout(timer);
  }, [all, count, lines]);
  return (
    <div className="laptop__terminal">
      <p className="visually-hidden">{lines.filter((l) => l.trim() !== '$').join('. ')}</p>
      <pre aria-hidden="true">
        {all.slice(0, count)}
        <b />
      </pre>
    </div>
  );
}
