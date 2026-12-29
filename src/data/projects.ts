import { hackathonPipeline, resumeArchitecture, sakshamArchitecture } from './diagrams';
import type { Project } from './types';

/**
 * Add a project here and it gets its own spread in the book of projects, an entry in
 * that book's contents page, and a dedicated detail page. Nothing else changes.
 *
 * Facts come from the resumes, each repository's README and the live sites.
 * Leave `role` or `results` out when unknown: a pencil note is shown instead.
 */
export const projects: Project[] = [
  {
    id: 'saksham',
    name: 'Saksham',
    tagline: 'An internship and placement portal for four kinds of user.',
    description:
      'Saksham brings students, faculty mentors, placement cells and employers into one portal, from first application to final offer.',
    problem:
      'Coordinating internships across institutions, employers and students is largely manual, and every party keeps its own records.',
    period: 'Aug 2025 – Dec 2025',
    status: 'Smart India Hackathon 2025 — Winner',
    contributions: [
      'Four user roles across 15+ modules',
      'FastAPI services for AI mock interviews',
      'ML-based internship recommendations',
    ],
    technologies: ['Next.js', 'React', 'TypeScript', 'Python', 'FastAPI', 'PostgreSQL', 'Prisma'],
    results: ['Winning entry, Smart India Hackathon 2025.'],
    figure: { kind: 'image', src: './images/saksham.jpg', alt: 'Saksham landing page' },
    figureCaption: 'The portal’s public landing page',
    links: { live: 'https://sih25-one.vercel.app', github: 'https://github.com/xcurx/sih25' },
    featured: true,
    detail: [
      {
        heading: 'Overview',
        paragraphs: [
          'Saksham is a full-stack internship and training platform built by a team for Smart India Hackathon 2025. Each of its four user types gets a dashboard shaped around their part of the placement process.',
          'Applications, interviews and approvals move through one shared system rather than between spreadsheets and inboxes.',
        ],
      },
      {
        heading: 'The problem',
        paragraphs: [
          'Placement work crosses organisational lines. A single internship involves a student, a mentor, a placement cell and an employer, and the hand-offs between them are where time and information get lost.',
        ],
      },
      {
        heading: 'Architecture',
        paragraphs: [
          'The web client and API are a single Next.js application. Recommendations run in a separate Python service, so the ML dependencies never touch the request path of the main app.',
        ],
        figure: { kind: 'diagram', diagram: sakshamArchitecture },
        caption: 'Simplified view, from the project’s README',
      },
      {
        heading: 'How recommendations are scored',
        paragraphs: ['A hybrid score balances meaning against hard requirements:'],
        items: [
          { title: '40% — Semantic similarity', text: 'Vector similarity between profile and posting' },
          { title: '35% — Skill match', text: 'Jaccard overlap of listed skills' },
          { title: '15% — Department match' },
          { title: '10% — Requirement match' },
        ],
      },
      {
        heading: 'Engineering contributions',
        items: [
          { title: 'Role-based platform', text: 'Four user roles and 15+ modules covering applications and interviews.' },
          { title: 'AI services', text: 'FastAPI services for mock interviews and recommendations.' },
        ],
        pending: 'Which parts were mine, and which were the team’s',
      },
      { heading: 'Technical challenges', pending: 'The hardest problem on this project, and how it was solved' },
      { heading: 'Result', paragraphs: ['The project won Smart India Hackathon 2025.'] },
    ],
  },
  {
    id: 'elevate',
    name: 'ELEVATE',
    tagline: 'Virtual hackathons, where industry meets academia.',
    description:
      'ELEVATE is a platform for hosting and joining virtual hackathons, connecting corporate challenges with academic innovation.',
    problem:
      'Companies have real problems and universities have eager builders, but running a hackathon that joins them takes a patchwork of tools.',
    contributions: [
      'Customizable hackathon stages',
      'Team formation and mentorship',
      'Judging and gamification',
    ],
    technologies: ['Next.js', 'React', 'Tailwind CSS', 'PostgreSQL', 'Prisma', 'Auth.js'],
    figure: { kind: 'image', src: './images/elevate.jpg', alt: 'ELEVATE landing page' },
    figureCaption: 'Landing page, with sample event cards',
    links: {
      live: 'https://abhiyantas-9-22-sdg-9.vercel.app/',
      github: 'https://github.com/xcurx/ABHIYANTAS_9.22_SDG9',
    },
    featured: true,
    detail: [
      {
        heading: 'Overview',
        paragraphs: [
          'ELEVATE lets organisations host virtual hackathons and lets students, researchers and startups take part in them. It covers hackathons, coding contests and organisation accounts.',
        ],
      },
      {
        heading: 'The problem',
        paragraphs: [
          'A hackathon needs registration, teams, mentors, submissions and judging. The project sets out to hold that entire lifecycle in one place.',
        ],
      },
      {
        heading: 'Architecture',
        paragraphs: [
          'The central idea is a configurable pipeline: each event is a sequence of stages that an organiser can arrange, rather than one fixed format.',
        ],
        figure: { kind: 'diagram', diagram: hackathonPipeline },
        caption: 'An example stage pipeline, from the platform plan',
      },
      { heading: 'Engineering contributions', pending: 'My role on the team and the parts I built' },
      { heading: 'Technical challenges', pending: 'What proved difficult, and what I would do differently' },
      { heading: 'Results', pending: 'Outcome of the project' },
    ],
  },
  {
    id: 'ai-resume-builder',
    name: 'AI Resume Builder',
    tagline: 'From blank page to finished resume, one section at a time.',
    description:
      'A resume platform with a guided builder, live preview and several templates, so writing and layout happen side by side.',
    problem:
      'Most people write a resume rarely and format it painfully. The structure should come from the tool; the attention should go to the words.',
    role: 'Designed and built the product, client and API.',
    contributions: [
      'Six-section guided builder',
      'Live preview with PDF export',
      'Express API with JWT authentication',
    ],
    technologies: ['React', 'Vite', 'Node.js', 'Express', 'MongoDB', 'Tailwind CSS'],
    figure: { kind: 'image', src: './images/ai-resume-builder.jpg', alt: 'AI Resume Builder landing page headline' },
    figureCaption: 'The product’s opening line',
    links: {
      live: 'https://ai-resume-builder-two-navy.vercel.app/',
      github: 'https://github.com/inferno113/AI-Resume-Builder',
    },
    featured: true,
    detail: [
      {
        heading: 'Overview',
        paragraphs: [
          'AI Resume Builder is a full-stack product taken from zero to one. A dashboard holds multiple resumes; each opens in a builder that walks through six sections while the finished page updates alongside.',
        ],
      },
      {
        heading: 'The problem',
        paragraphs: [
          'Resume writing mixes two jobs, deciding what to say and making it look right. Handling structure and layout in the product leaves the writer with only the first.',
        ],
      },
      {
        heading: 'Architecture',
        paragraphs: ['A React client and an Express API live in one repository, with MongoDB behind them.'],
        figure: { kind: 'diagram', diagram: resumeArchitecture },
        caption: 'Client, API and storage',
      },
      {
        heading: 'Engineering contributions',
        items: [
          { title: 'Guided builder', text: 'Personal info, summary, experience, education, projects and skills.' },
          { title: 'Live preview', text: 'Edits appear on the page as they are typed, with print and download.' },
          { title: 'Templates', text: 'Four layouts with a choice of accent colour, and public or private visibility.' },
          { title: 'Authentication', text: 'JWT sessions enforced in Express middleware.' },
        ],
      },
      { heading: 'Technical challenges', pending: 'Notes on preview performance and PDF fidelity' },
      { heading: 'Results', pending: 'Usage or feedback worth reporting' },
    ],
  },
  {
    id: 'code-engine',
    name: 'LeetCode Code Engine',
    tagline: 'A chapter still being written.',
    description: 'A code engine currently in development. This page will grow as the work does.',
    status: 'In progress',
    contributions: [],
    technologies: [],
    figure: { kind: 'plate', plate: 'terminal' },
    figureCaption: 'On the workbench',
    links: {},
    featured: false,
    detail: [
      {
        heading: 'Status',
        paragraphs: ['This project is in progress. It is listed here as current work, not as a finished product.'],
      },
      { heading: 'The problem', pending: 'What this engine is for' },
      { heading: 'Architecture', pending: 'Design notes, once they settle' },
    ],
  },
];
