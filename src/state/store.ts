import { create } from 'zustand';

export type Phase =
  | 'LOADING'
  /** Browsing the row. A chosen book is slid out but still standing. */
  | 'LIBRARY_IDLE'
  /** The book turns from upright to flat. */
  | 'BOOK_TRANSITIONING'
  | 'BOOK_LANDING'
  | 'BOOK_OPENING'
  | 'READING_MODE'
  | 'PAGE_TURNING'
  | 'DETAIL_TRANSITION'
  | 'DETAIL_VIEW'
  | 'BOOK_CLOSING'
  | 'RETURNING_TO_LIBRARY';

/** Legal transitions. Anything else is a programming error and is reported. */
const TRANSITIONS: Record<Phase, readonly Phase[]> = {
  LOADING: ['LIBRARY_IDLE'],
  LIBRARY_IDLE: ['BOOK_TRANSITIONING'],
  BOOK_TRANSITIONING: ['BOOK_LANDING'],
  BOOK_LANDING: ['BOOK_OPENING'],
  BOOK_OPENING: ['READING_MODE'],
  READING_MODE: ['PAGE_TURNING', 'DETAIL_TRANSITION', 'BOOK_CLOSING'],
  PAGE_TURNING: ['READING_MODE'],
  DETAIL_TRANSITION: ['DETAIL_VIEW', 'READING_MODE'],
  DETAIL_VIEW: ['DETAIL_TRANSITION'],
  BOOK_CLOSING: ['RETURNING_TO_LIBRARY'],
  RETURNING_TO_LIBRARY: ['LIBRARY_IDLE'],
};

/** Phases in which visitor input is accepted. All others are animating. */
export const isInteractive = (phase: Phase): boolean => phase === 'LIBRARY_IDLE' || phase === 'READING_MODE' || phase === 'DETAIL_VIEW';

/** Screen-space rectangle of a link printed on a page. */
export interface Hotspot {
  key: string;
  left: number;
  top: number;
  width: number;
  height: number;
}

/** A link written on the card beside the photograph. Its box is in 0..1 of the window. */
export interface NoteBox {
  label: string;
  url: string;
  left: number;
  top: number;
  width: number;
  height: number;
}

interface LibraryState {
  phase: Phase;
  loadProgress: number;
  loadLabel: string;
  /** False when WebGL is missing or failed: the flat edition is shown instead. */
  webgl: boolean;
  /** Visitor asked for the flat edition. */
  plainEdition: boolean;
  /** The book last chosen in the row. */
  activeIndex: number;
  /** Whether that book is slid out of the row. At first, none is. */
  pulled: boolean;
  /** Foot of the slid-out book on screen, in 0..1, where its caption hangs. */
  anchor: { x: number; y: number };
  bookId: string | null;
  spread: number;
  /** On narrow screens the camera frames one page at a time. */
  singlePage: boolean;
  side: 'left' | 'right';
  detailId: string | null;
  textView: boolean;
  muted: boolean;
  hotspots: Hotspot[];
  noteLinks: NoteBox[];
}

export const useLibrary = create<LibraryState>(() => ({
  phase: 'LOADING',
  loadProgress: 0,
  loadLabel: 'Lighting the lamps',
  webgl: true,
  plainEdition: false,
  activeIndex: 0,
  pulled: false,
  anchor: { x: 0.5, y: 0.8 },
  bookId: null,
  spread: 0,
  singlePage: false,
  side: 'left',
  detailId: null,
  textView: false,
  muted: true,
  hotspots: [],
  noteLinks: [],
}));

export const getState = useLibrary.getState;
export const setState = useLibrary.setState;

export function transition(next: Phase): void {
  const { phase } = getState();
  if (phase === next) return;
  if (!TRANSITIONS[phase].includes(next)) console.error(`Illegal transition ${phase} -> ${next}`);
  setState({ phase: next });
}

// Development only: lets browser tests read the current state.
if (import.meta.env.DEV) Object.assign(window, { __library: useLibrary });
