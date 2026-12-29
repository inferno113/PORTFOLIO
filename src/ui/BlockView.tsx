import type { Action, Block, Figure } from '../data/types';
import { ActionLink } from './ActionLink';
import { DiagramView } from './DiagramView';
import { PlateView } from './PlateView';

export function FigureView({ figure, caption }: { figure: Figure; caption?: string }) {
  return (
    <figure className="figure">
      {figure.kind === 'image' ? <img src={figure.src} alt={figure.alt} loading="lazy" /> : figure.kind === 'diagram' ? <DiagramView diagram={figure.diagram} /> : <PlateView plate={figure.plate} />}
      {caption && <figcaption>{caption}</figcaption>}
    </figure>
  );
}

interface Props {
  blocks: Block[];
  showActions?: boolean;
  onFollow?: (action: Exclude<Action, { kind: 'href' }>) => void;
}

/** The same blocks the page painter prints, as semantic HTML. */
export function BlockView({ blocks, showActions = true, onFollow }: Props) {
  return (
    <>
      {blocks.map((block, i) => {
        switch (block.type) {
          case 'label':
            return <p key={i} className="label">{block.text}</p>;
          case 'title':
            return <h3 key={i}>{block.text}</h3>;
          case 'numeral':
            return <p key={i} className="numeral">{block.text}</p>;
          case 'lead':
            return <p key={i} className="lead">{block.text}</p>;
          case 'text':
            return <p key={i}>{block.text}</p>;
          case 'quote':
            return <p key={i} className="lead lead--large">{block.text}</p>;
          case 'script':
            return <p key={i} className="script">{block.text}</p>;
          case 'note':
            return <p key={i} className="pencil">[ {block.text} ]</p>;
          case 'list': {
            const items = block.items.map((item) => (
              <li key={item.title}>
                <strong>{item.action && showActions ? <ActionLink action={item.action} className="inline-link" onFollow={onFollow}>{item.title}</ActionLink> : item.title}</strong>
                {item.text && <span>{item.text}</span>}
              </li>
            ));
            return block.numbered ? <ol key={i} className="entries">{items}</ol> : <ul key={i} className="entries">{items}</ul>;
          }
          case 'facts':
            return (
              <dl key={i} className="facts">
                {block.rows.map(([k, v]) => (
                  <div key={k}>
                    <dt>{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
              </dl>
            );
          case 'timeline':
            return (
              <ol key={i} className="entries">
                {block.items.map((item) => (
                  <li key={item.when + item.title}>
                    <strong>
                      {item.when} — {item.title}
                    </strong>
                    {item.text && <span>{item.text}</span>}
                  </li>
                ))}
              </ol>
            );
          case 'tags':
            return <p key={i} className="tags">{block.items.join(' · ')}</p>;
          case 'figure':
            // Out of sight, for screen readers alone, an illustration has nothing to say.
            return showActions || block.figure.kind !== 'plate' ? <FigureView key={i} figure={block.figure} caption={block.caption} /> : null;
          case 'actions':
            return showActions ? (
              <p key={i} className="actions">
                {block.items.map((action, n) => (
                  <ActionLink key={n} action={action} className={`button ${n ? 'button--quiet' : ''}`} onFollow={onFollow} />
                ))}
              </p>
            ) : null;
          case 'rule':
          case 'space':
            return null;
        }
      })}
    </>
  );
}
