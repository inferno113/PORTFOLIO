import { projects } from './projects';
import { titles } from './titles';
import type { Detail } from './types';

const saksham = projects.find((p) => p.id === 'saksham');

export const achievementDetails: Detail[] = [
  {
    id: 'sih-2025',
    eyebrow: `${titles.achievements} · 2025`,
    title: 'Smart India Hackathon',
    subtitle: 'Finalist in 2024. Winner in 2025.',
    status: 'Winner, 2025',
    cloth: '#6d1220',
    screens: saksham?.screens?.slice(0, 2),
    hero: { kind: 'image', src: './images/saksham.jpg', alt: 'Saksham, the winning project' },
    heroCaption: 'Saksham, the 2025 winning entry',
    facts: [
      ['Event', 'Smart India Hackathon'],
      ['Project', 'Saksham'],
      ['Part', 'Front end'],
    ],
    figures: [
      ['2', 'attempts'],
      ['1st', 'in 2025'],
    ],
    stack: [],
    links: { live: 'https://sih25-one.vercel.app', github: 'https://github.com/xcurx/sih25' },
    sections: [
      {
        heading: 'Two attempts',
        paragraphs: ['The first run at Smart India Hackathon, in 2024, ended in the final. The second, in 2025, ended with a win.'],
      },
      {
        heading: 'What we built',
        paragraphs: [
          'Saksham puts students, faculty mentors, placement cells and employers into one portal, where an internship moves from first application to final offer.',
          `Its own page in ${titles.projects} walks through the system, and lets you work the recommendation formula by hand.`,
        ],
      },
      { heading: 'From the final', pending: 'Photographs and a few lines about the finale' },
    ],
  },
  {
    id: 'pitchers',
    eyebrow: `${titles.achievements} · Leadership`,
    title: 'Pitchers',
    subtitle: 'Leading a startup pitching platform at E-Cell, IIIT Nagpur.',
    cloth: '#5a2a16',
    hero: { kind: 'plate', plate: 'laurel' },
    facts: [
      ['Organisation', 'E-Cell, IIIT Nagpur'],
      ['Role', 'Lead, Pitchers'],
      ['Period', '2024 – 2025'],
    ],
    figures: [
      ['100+', 'teams'],
      ['12', 'organisers'],
      ['15', 'startups shortlisted'],
    ],
    stack: [],
    links: {},
    sections: [
      {
        heading: 'Overview',
        paragraphs: ['Pitchers brought together more than a hundred teams to present startup ideas. I led the planning, with a team of twelve.'],
      },
      {
        heading: 'From a hundred to fifteen',
        paragraphs: ['Every dot is a team.'],
        demo: 'shortlist',
      },
      {
        heading: 'What I did',
        items: [
          { title: 'Planning', text: 'Coordinated a 12-member team across registration, evaluation and shortlisting.' },
          { title: 'Evaluation', text: 'Defined the criteria and streamlined screening down to the top 15 startups.' },
        ],
      },
      { heading: 'Looking back', pending: 'What leading this taught me' },
    ],
  },
];
