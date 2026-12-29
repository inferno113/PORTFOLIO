import { titles } from './titles';
import type { Detail } from './types';

export const achievementDetails: Detail[] = [
  {
    id: 'sih-2025',
    eyebrow: `${titles.achievements} · 2025`,
    title: 'Smart India Hackathon',
    subtitle: 'Finalist in 2024. Winner in 2025.',
    hero: { kind: 'image', src: './images/saksham.jpg', alt: 'Saksham, the winning project' },
    heroCaption: 'Saksham, the 2025 winning entry',
    facts: [
      ['Event', 'Smart India Hackathon'],
      ['2025', 'Winner'],
      ['2024', 'Finalist'],
      ['Project', 'Saksham'],
    ],
    stack: ['Next.js', 'TypeScript', 'Python', 'FastAPI'],
    links: { live: 'https://sih25-one.vercel.app', github: 'https://github.com/xcurx/sih25' },
    sections: [
      {
        heading: 'Two attempts',
        paragraphs: [
          'The first run at Smart India Hackathon, in 2024, ended as a finalist. The second, in 2025, ended with a win.',
        ],
      },
      {
        heading: 'What we built',
        paragraphs: [
          `Saksham is an internship and training platform with four user roles and more than fifteen modules. Its own page in ${titles.projects} covers the engineering.`,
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
    hero: { kind: 'plate', plate: 'laurel' },
    facts: [
      ['Organisation', 'E-Cell, IIIT Nagpur'],
      ['Role', 'Lead, Pitchers'],
      ['Period', '2024 – 2025'],
      ['Team', '12 members'],
    ],
    stack: [],
    links: {},
    sections: [
      {
        heading: 'Overview',
        paragraphs: ['Pitchers brought together more than 100 teams to present startup ideas.'],
      },
      {
        heading: 'Contributions',
        items: [
          { title: 'Planning', text: 'Coordinated a 12-member team across registration, evaluation and shortlisting.' },
          { title: 'Evaluation', text: 'Defined the criteria and streamlined screening down to the top 15 startups.' },
        ],
      },
      { heading: 'Looking back', pending: 'What leading this taught me' },
    ],
  },
];
