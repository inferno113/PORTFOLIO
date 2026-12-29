import { useEffect, useRef } from 'react';
import { bookById } from '../data/books';
import { detailById, detailNeighbours, locateDetail } from '../data/details';
import type { Detail } from '../data/types';
import { navigator as library } from '../state/navigator';
import { useLibrary } from '../state/store';
import { ActionLink } from './ActionLink';
import { Arrow } from './Arrow';
import { FigureView } from './BlockView';

/** The sheet that turned towards the visitor, now a full page. */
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
  const { previous, next } = detailNeighbours(detail.id);
  const bookTitle = bookById(locateDetail(detail.id)?.bookId ?? '')?.title;

  return (
    <div ref={scroller} className={`detail ${phase === 'DETAIL_TRANSITION' ? 'detail--leaving' : ''}`} role="dialog" aria-modal="true" aria-label={detail.title} tabIndex={-1}>
      <div className="detail__bar">
        <button type="button" className="textual textual--ink" onClick={() => library.closeDetail()}>
          <Arrow back /> Back to {bookTitle ?? 'the book'}
        </button>
      </div>
      <DetailArticle key={detail.id} detail={detail} />
      {previous && next && (
        <nav className="detail__neighbours" aria-label="More from this book">
          {previous.id !== next.id && (
            <button type="button" onClick={() => library.openDetail(previous.id)}>
              <span>Previous</span>
              {previous.title}
            </button>
          )}
          <button type="button" className="is-next" onClick={() => library.openDetail(next.id)}>
            <span>Next</span>
            {next.title}
          </button>
        </nav>
      )}
    </div>
  );
}

/** Reusable long-form template; every part is optional except the title. */
export function DetailArticle({ detail }: { detail: Detail }) {
  return (
    <article className="detail__article">
      <header className="detail__head">
        <p className="label">{detail.eyebrow}</p>
        <h1>{detail.title}</h1>
        <p className="lead lead--large">{detail.subtitle}</p>
        {detail.status && <p className="script">{detail.status}</p>}
      </header>

      {detail.hero.kind !== 'plate' && (
        <div className={`detail__hero detail__hero--${detail.hero.kind}`}>
          <FigureView figure={detail.hero} caption={detail.heroCaption} />
        </div>
      )}

      <div className="detail__body">
        <aside aria-label="At a glance">
          <dl className="facts">
            {detail.facts.map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
            {detail.stack.length > 0 && (
              <div>
                <dt>Stack</dt>
                <dd>{detail.stack.join(', ')}</dd>
              </div>
            )}
          </dl>
          {(detail.links.live || detail.links.github) && (
            <p className="actions">
              {detail.links.live && <ActionLink action={{ kind: 'href', label: 'Visit the live site', url: detail.links.live }} className="button button--paper" />}
              {detail.links.github && <ActionLink action={{ kind: 'href', label: 'Source on GitHub', url: detail.links.github }} className="button button--paper button--quiet" />}
            </p>
          )}
        </aside>
        <div className="detail__sections">
          {detail.sections.map((section) => (
            <section key={section.heading}>
              <h2>{section.heading}</h2>
              {section.paragraphs?.map((p) => <p key={p}>{p}</p>)}
              {section.items && (
                <ul className="entries">
                  {section.items.map((item) => (
                    <li key={item.title}>
                      <strong>{item.title}</strong>
                      {item.text && <span>{item.text}</span>}
                    </li>
                  ))}
                </ul>
              )}
              {section.figure && <FigureView figure={section.figure} caption={section.caption} />}
              {section.pending && <p className="pencil">[ To be written: {section.pending} ]</p>}
            </section>
          ))}
        </div>
      </div>
    </article>
  );
}
