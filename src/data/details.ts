import { achievementDetails } from './achievements';
import { books } from './books';
import { experienceDetails } from './experience';
import { projects } from './projects';
import { titles } from './titles';
import type { Detail, Page, Project } from './types';

function projectDetail(project: Project): Detail {
  return {
    id: project.id,
    eyebrow: titles.projects,
    title: project.name,
    subtitle: project.tagline,
    status: project.status,
    cloth: project.cloth,
    screens: project.screens,
    terminal: project.terminal,
    hero: project.figure,
    heroCaption: project.figureCaption,
    facts: [
      ...(project.period ? ([['When', project.period]] as [string, string][]) : []),
      ['My part', project.part ?? 'To be written'],
    ],
    figures: project.figures,
    stack: project.shelf ?? project.technologies.map((name) => ({ name })),
    sections: project.detail,
    links: project.links,
  };
}

export const details: Detail[] = [...projects.map(projectDetail), ...experienceDetails, ...achievementDetails];

export const detailById = (id: string): Detail | undefined => details.find((d) => d.id === id);

export interface DetailLocation {
  bookId: string;
  spread: number;
  side: 'left' | 'right';
}

const opensDetail = (page: Page, id: string): boolean =>
  page.blocks.some((b) => b.type === 'actions' && b.items.some((a) => a.kind === 'detail' && a.id === id));

/** Finds the spread that links to a detail page, so a visitor returns to the right place. */
export function locateDetail(id: string): DetailLocation | undefined {
  for (const book of books) {
    for (let spread = 0; spread < book.spreads.length; spread++) {
      if (opensDetail(book.spreads[spread].left, id)) return { bookId: book.id, spread, side: 'left' };
      if (opensDetail(book.spreads[spread].right, id)) return { bookId: book.id, spread, side: 'right' };
    }
  }
  return undefined;
}

/** Previous and next detail pages within the same book, wrapping at either end. */
export function detailNeighbours(id: string): { previous?: Detail; next?: Detail } {
  const bookId = locateDetail(id)?.bookId;
  const siblings = details.filter((d) => locateDetail(d.id)?.bookId === bookId);
  if (siblings.length < 2) return {};
  const i = siblings.findIndex((d) => d.id === id);
  return {
    previous: siblings[(i - 1 + siblings.length) % siblings.length],
    next: siblings[(i + 1) % siblings.length],
  };
}
