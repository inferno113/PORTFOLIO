import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { Detail, DetailSection } from '../../data/types';
import { clamp } from '../../utils/math';
import { ActionLink } from '../ActionLink';
import { Arrow } from '../Arrow';
import { FigureView } from '../BlockView';
import { Atmosphere } from './Atmosphere';
import { Demo } from './demos/Demo';
import { Laptop } from './Laptop';
import { Shelf } from './Shelf';
import { SystemMapView } from './SystemMap';
import { useReveal } from './useReveal';

interface Props {
  detail: Detail;
  back: { label: string; go: () => void };
  /** The pages before and after this one in the same book. */
  previous?: Detail;
  next?: Detail;
  onOpen: (id: string) => void;
}

/**
 * One project or story in full. The visitor is still in the library: the work
 * runs on a laptop, its system is laid out on the leather, its tools stand on a
 * shelf. Everything shown comes from the data; every part is optional.
 */
export function CasePage({ detail, back, previous, next, onOpen }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const chapter = useReading(root, detail.id);
  useReveal(root, detail.id);

  const chapters = detail.stack.length ? [...detail.sections.map((s) => s.heading), 'On the shelf'] : detail.sections.map((s) => s.heading);
  const jump = (index: number): void => {
    const smooth = matchMedia('(prefers-reduced-motion: no-preference)').matches;
    root.current?.querySelectorAll('[data-chapter]')[index]?.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' });
  };

  return (
    <div ref={root} className="case" style={{ '--cloth': detail.cloth } as CSSProperties}>
      <Atmosphere />
      <div className="case__bar">
        <button type="button" className="textual" onClick={back.go}>
          <Arrow back /> {back.label}
        </button>
        <span className="case__here">{chapter >= 0 ? chapters[chapter] : detail.title}</span>
        <span className="case__ribbon" aria-hidden="true" />
      </div>
      {chapters.length > 2 && (
        <nav className="case__rail" aria-label="On this page">
          <ol>
            {chapters.map((name, i) => (
              <li key={name}>
                <button type="button" aria-current={i === chapter ? 'true' : undefined} onClick={() => jump(i)}>
                  <span>{name}</span>
                </button>
              </li>
            ))}
          </ol>
        </nav>
      )}

      <article>
        <Opening detail={detail} />
        {detail.sections.map((section, i) => (
          <Chapter key={section.heading} section={section} number={i + 1} />
        ))}
        {detail.stack.length > 0 && (
          <section className="chapter chapter--wide" data-chapter>
            <header data-reveal="">
              <span className="chapter__numeral">{roman(detail.sections.length + 1)}</span>
              <h2>On the shelf</h2>
            </header>
            <div className="chapter__body" data-reveal="">
              <Shelf key={detail.id} books={detail.stack} />
            </div>
          </section>
        )}
      </article>

      {previous && next && (
        <nav className="case__neighbours" aria-label="More from this book">
          {previous.id !== next.id && <Neighbour detail={previous} label="Previous" onOpen={onOpen} />}
          <Neighbour detail={next} label="Next" onOpen={onOpen} />
        </nav>
      )}
    </div>
  );
}

function Opening({ detail }: { detail: Detail }) {
  const { title, eyebrow, subtitle, status, facts, figures, links, screens, terminal, hero, heroCaption } = detail;
  return (
    <header className="opening">
      <div className="opening__words">
        <p className="kicker">{eyebrow}</p>
        <h1 className={title.length > 16 ? 'is-long' : title.length > 9 ? 'is-medium' : ''}>{title}</h1>
        <p className="lead lead--large">{subtitle}</p>
        {status && <p className="script">{status}</p>}
        {(links.live || links.github) && (
          <p className="actions">
            {links.live && <ActionLink action={{ kind: 'href', label: 'Visit the live site', url: links.live }} className="button" />}
            {links.github && <ActionLink action={{ kind: 'href', label: 'Source on GitHub', url: links.github }} className="button button--quiet" />}
          </p>
        )}
        <dl className="opening__facts">
          {facts.map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="opening__desk">
        {screens || terminal ? (
          <Laptop screens={screens ?? []} terminal={terminal} address={links.live && new URL(links.live).host} />
        ) : (
          <div className="mat opening__plan">
            <FigureView figure={hero} caption={heroCaption} />
          </div>
        )}
      </div>
      {figures && (
        <dl className="opening__figures" data-reveal="">
          {figures.map(([value, label]) => (
            <div key={label}>
              <dd>{value}</dd>
              <dt>{label}</dt>
            </div>
          ))}
        </dl>
      )}
    </header>
  );
}

function Chapter({ section, number }: { section: DetailSection; number: number }) {
  const { heading, paragraphs, map, demo, items, fixes, figure, caption, pending } = section;
  const wide = map || demo || fixes || figure || (items && items.length > 2);
  return (
    <section className={`chapter ${wide ? 'chapter--wide' : ''}`} data-chapter>
      <header data-reveal="">
        <span className="chapter__numeral">{roman(number)}</span>
        <h2>{heading}</h2>
      </header>
      <div className="chapter__body">
        {paragraphs && (
          <div className="chapter__text" data-reveal="">
            {paragraphs.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>
        )}
        {map && (
          <div data-reveal="">
            <SystemMapView map={map} />
          </div>
        )}
        {demo && (
          <div data-reveal="">
            <Demo id={demo} />
          </div>
        )}
        {items && (
          <ul className={`plates ${items.length > 2 ? '' : 'plates--few'}`}>
            {items.map((item) => (
              <li key={item.title} data-reveal="">
                <h3>{item.title}</h3>
                {item.text && <p>{item.text}</p>}
              </li>
            ))}
          </ul>
        )}
        {fixes && (
          <ol className="fixes">
            {fixes.map(({ title, problem, fix }) => (
              <li key={title} data-reveal="">
                <h3>{title}</h3>
                <p>
                  <b>What broke</b>
                  {problem}
                </p>
                <p>
                  <b>The fix</b>
                  {fix}
                </p>
              </li>
            ))}
          </ol>
        )}
        {figure && (
          <div data-reveal="">
            <FigureView figure={figure} caption={caption} />
          </div>
        )}
        {pending && <p className="pencil">[ To be written: {pending} ]</p>}
      </div>
    </section>
  );
}

/** Another page of the same book, standing closed. It slides up when considered. */
function Neighbour({ detail, label, onOpen }: { detail: Detail; label: string; onOpen: (id: string) => void }) {
  return (
    <button type="button" className={`neighbour neighbour--${label.toLowerCase()}`} style={{ '--cloth': detail.cloth } as CSSProperties} onClick={() => onOpen(detail.id)}>
      <span className="neighbour__book" aria-hidden="true">
        <i />
      </span>
      <span className="neighbour__words">
        <span className="kicker">{label}</span>
        <strong>{detail.title}</strong>
        <span>{detail.subtitle}</span>
      </span>
    </button>
  );
}

/** Follows the reader: how far down the page as --read, 0..1, and the chapter being read, or -1 before the first. */
function useReading(root: React.RefObject<HTMLDivElement | null>, key: string): number {
  const [chapter, setChapter] = useState(-1);
  useEffect(() => {
    const page = root.current;
    if (!page) return;
    let frame = 0;
    const measure = (): void => {
      frame = 0;
      const { top, height } = page.getBoundingClientRect();
      page.style.setProperty('--read', clamp(-top / Math.max(1, height - innerHeight)).toFixed(4));
      const tops = [...page.querySelectorAll('[data-chapter]')].map((c) => c.getBoundingClientRect().top);
      setChapter(tops.filter((t) => t < innerHeight * 0.45).length - 1);
    };
    const moved = (): void => {
      frame ||= requestAnimationFrame(measure);
    };
    measure();
    // Captured, because the page may scroll inside a dialog rather than with the window.
    addEventListener('scroll', moved, { passive: true, capture: true });
    addEventListener('resize', moved);
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener('scroll', moved, { capture: true });
      removeEventListener('resize', moved);
    };
  }, [root, key]);
  return chapter;
}

const NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
const roman = (n: number): string => NUMERALS[n - 1] ?? String(n);
