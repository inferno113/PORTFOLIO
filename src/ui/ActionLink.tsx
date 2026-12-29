import type { CSSProperties, ReactNode } from 'react';
import type { Action } from '../data/types';
import { navigator as library } from '../state/navigator';
import { isExternal, safeHref } from '../utils/links';

interface Props {
  action: Action;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
  /** Overrides how in-library actions are followed (used by the flat edition). */
  onFollow?: (action: Exclude<Action, { kind: 'href' }>) => void;
}

function follow(action: Exclude<Action, { kind: 'href' }>): void {
  if (action.kind === 'detail') library.openDetail(action.id);
  else library.toSpread(action.spread);
}

/** Renders any content action as the right kind of accessible control. */
export function ActionLink({ action, className, style, children, onFollow = follow }: Props) {
  if (action.kind === 'href') {
    const href = safeHref(action.url);
    if (!href) return null;
    const external = isExternal(href);
    return (
      <a className={className} style={style} href={href} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
        {children ?? action.label}
        {external && <span className="visually-hidden"> (opens in a new tab)</span>}
      </a>
    );
  }
  return (
    <button type="button" className={className} style={style} onClick={() => onFollow(action)}>
      {children ?? action.label}
    </button>
  );
}
