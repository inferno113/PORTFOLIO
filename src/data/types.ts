/** Content model. Everything the visitor reads is described with these types. */

export type Action =
  | { kind: 'detail'; label: string; id: string }
  | { kind: 'href'; label: string; url: string }
  | { kind: 'spread'; label: string; spread: number };

export interface DiagramNode {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
  sub?: string;
  accent?: boolean;
}

export interface DiagramEdge {
  from: string;
  to: string;
  label?: string;
  dashed?: boolean;
  both?: boolean;
}

export interface Diagram {
  width: number;
  height: number;
  /** Text alternative, read by assistive technology. */
  alt: string;
  nodes: DiagramNode[];
  edges: DiagramEdge[];
}

/** Line illustrations drawn in code; see world/textures/plates.ts. */
export type PlateId =
  | 'typecase'
  | 'gears'
  | 'network'
  | 'containers'
  | 'cylinders'
  | 'browser'
  | 'instruments'
  | 'tree'
  | 'monogram'
  | 'laurel'
  | 'terminal'
  | 'envelope';

export type Figure =
  | { kind: 'image'; src: string; alt: string }
  | { kind: 'diagram'; diagram: Diagram }
  | { kind: 'plate'; plate: PlateId };

/** Absolute placement in page units (a page is 1000 wide by 1350 high). */
export interface Placement {
  x: number;
  y: number;
  w: number;
}

export type Block = { at?: Placement } & (
  | { type: 'label'; text: string; align?: 'left' | 'right' | 'center' }
  | { type: 'title'; text: string; size?: number; italic?: boolean; align?: 'left' | 'center' | 'right' }
  | { type: 'lead'; text: string; size?: number }
  | { type: 'text'; text: string; dropCap?: boolean }
  | { type: 'quote'; text: string; size?: number }
  | { type: 'script'; text: string; size?: number; tilt?: number; align?: 'left' | 'center' | 'right' }
  | { type: 'numeral'; text: string; size?: number; align?: 'left' | 'center' | 'right' }
  | { type: 'rule'; short?: boolean }
  | { type: 'space'; h: number }
  | { type: 'list'; numbered?: boolean; items: { title: string; text?: string; action?: Action }[] }
  | { type: 'facts'; rows: [string, string][] }
  | { type: 'timeline'; items: { when: string; title: string; text?: string }[] }
  | { type: 'tags'; items: string[] }
  | { type: 'figure'; figure: Figure; h: number; caption?: string; tilt?: number; frame?: boolean }
  | { type: 'actions'; items: Action[] }
  /** Pencil annotation: used for details that are still to be written. */
  | { type: 'note'; text: string }
);

/** Every link on a page, in the order the painter prints them. */
export const actionsOf = (page: Page): Action[] =>
  page.blocks.flatMap((b) => (b.type === 'actions' ? b.items : b.type === 'list' ? b.items.flatMap((i) => i.action ?? []) : []));

export interface Page {
  blocks: Block[];
  /** 'tinted' gives a warmer, darker sheet for chapter openers. */
  tone?: 'ivory' | 'tinted';
}

export interface Spread {
  /** Short name used by navigation and assistive technology. */
  title: string;
  left: Page;
  right: Page;
}

export type CoverArt = 'author' | 'workshop' | 'milestones' | 'handbook' | 'fieldnotes' | 'nextchapter';

/** What a book is bound in: grained leather with raised cords, or woven cloth. */
export type Binding = 'leather' | 'linen';

export interface CoverDesign {
  art: CoverArt;
  /** Two or three characters stamped at the foot of the spine. */
  mark: string;
  binding: Binding;
  /** Colour of the leather or cloth. */
  cloth: string;
  /** Contrasting strip along the hinge. */
  band: string;
  /** Second ink used sparingly in the artwork. */
  ink: string;
  foil: string;
  endpaper: string;
}

export interface Book {
  id: string;
  numeral: string;
  title: string;
  category: string;
  description: string;
  cover: CoverDesign;
  /** Relative size of the book and its page-block thickness in world units. */
  scale: number;
  thickness: number;
  spreads: Spread[];
}

export interface Links {
  live?: string;
  github?: string;
}

/** One stop on a journey through a system. */
export interface FlowStep {
  /** Where it happens: the id of a node. */
  at: string;
  title: string;
  text: string;
  /** The call, file or rule behind it, set in the editor's typeface. */
  code?: string;
}

export interface Flow {
  label: string;
  steps: FlowStep[];
}

/** A system laid out as a map: parts that explain themselves, and journeys through them. */
export interface SystemMap extends Diagram {
  /** What each node is for, by id. */
  about: Record<string, string>;
  flows: Flow[];
}

/** Something that went wrong, and what was done about it. */
export interface Fix {
  title: string;
  problem: string;
  fix: string;
}

/** A picture of the running product, shown on the laptop. */
export interface Screen {
  src: string;
  alt: string;
  label: string;
}

/** Small working models of an idea; see ui/case/demos. */
export type DemoId = 'match-score' | 'stage-line' | 'certificate' | 'resume-preview' | 'reply-cleaner' | 'terminal' | 'compliance-cycle' | 'shortlist';

/** A chapter of a detail page. Everything but the heading is optional, and shown in this order. */
export interface DetailSection {
  heading: string;
  paragraphs?: string[];
  map?: SystemMap;
  demo?: DemoId;
  items?: { title: string; text?: string }[];
  fixes?: Fix[];
  figure?: Figure;
  caption?: string;
  /** Marks a section whose content is still to be written. */
  pending?: string;
}

/** A dedicated long-form page, reached through "Explore in detail". */
export interface Detail {
  id: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  status?: string;
  /** Colour of the leather and cloth on the page. */
  cloth: string;
  /** What the laptop shows: pictures, or a terminal that types these lines. With neither, `hero` is shown instead. */
  screens?: Screen[];
  terminal?: string[];
  hero: Figure;
  heroCaption?: string;
  facts: [string, string][];
  /** Counts worth seeing at a glance. Only ones that can be checked. */
  figures?: [string, string][];
  /** Each technology, and what it does here. */
  stack: { name: string; role?: string }[];
  sections: DetailSection[];
  links: Links;
}

export interface Project {
  id: string;
  name: string;
  tagline: string;
  description: string;
  problem?: string;
  /** Leave empty to show an editable placeholder instead of a claim. */
  role?: string;
  period?: string;
  status?: string;
  contributions: string[];
  technologies: string[];
  results?: string[];
  figure: Figure;
  figureCaption?: string;
  links: Links;
  featured: boolean;
  /** `role` in a few words. */
  part?: string;
  cloth: string;
  screens?: Screen[];
  terminal?: string[];
  figures?: [string, string][];
  /** What each of `technologies`, and anything else on the shelf, does in this project. */
  shelf?: { name: string; role?: string }[];
  detail: DetailSection[];
}
