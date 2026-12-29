import type { Diagram } from './types';

/** Simplified, conceptual diagrams. No internal service names are shown. */

export const terminalRelay: Diagram = {
  width: 1000,
  height: 560,
  alt: 'An engineer’s terminal and a cloud service each open a WebSocket to a rendezvous service, which bridges the two streams in both directions. Kubernetes and CoreDNS route each session to the right instance.',
  nodes: [
    { id: 'eng', x: 20, y: 60, w: 250, h: 130, label: 'Engineer', sub: 'browser terminal' },
    { id: 'rdv', x: 375, y: 40, w: 250, h: 170, label: 'Rendezvous', sub: 'goroutine bridge', accent: true },
    { id: 'svc', x: 730, y: 60, w: 250, h: 130, label: 'Cloud service', sub: 'remote shell' },
    { id: 'k8s', x: 205, y: 390, w: 270, h: 120, label: 'Downward API', sub: 'instance identity' },
    { id: 'dns', x: 535, y: 390, w: 270, h: 120, label: 'CoreDNS', sub: 'session routing' },
  ],
  edges: [
    { from: 'eng', to: 'rdv', label: 'ws', both: true },
    { from: 'svc', to: 'rdv', label: 'ws', both: true },
    { from: 'k8s', to: 'rdv', dashed: true },
    { from: 'dns', to: 'rdv', dashed: true },
  ],
};

export const complianceEngine: Diagram = {
  width: 1000,
  height: 640,
  alt: 'The compliance engine evaluates device posture, detects differences from the last result, encrypts and stores state, then synchronises over REST with retries so that Zero Trust access decisions can use it. A restart-safe scheduler triggers each run.',
  nodes: [
    { id: 'sch', x: 30, y: 30, w: 270, h: 120, label: 'Scheduler', sub: 'restart-safe' },
    { id: 'eval', x: 365, y: 30, w: 270, h: 120, label: 'Evaluate', sub: 'device posture', accent: true },
    { id: 'diff', x: 700, y: 30, w: 270, h: 120, label: 'Diff', sub: 'change detection' },
    { id: 'store', x: 700, y: 260, w: 270, h: 120, label: 'Persist', sub: 'AES-GCM encrypted' },
    { id: 'sync', x: 365, y: 260, w: 270, h: 120, label: 'Sync', sub: 'REST · retry / backoff' },
    { id: 'ztna', x: 365, y: 490, w: 270, h: 120, label: 'ZTNA', sub: 'access decisions' },
  ],
  edges: [
    { from: 'sch', to: 'eval' },
    { from: 'eval', to: 'diff' },
    { from: 'diff', to: 'store' },
    { from: 'store', to: 'sync' },
    { from: 'sync', to: 'ztna' },
  ],
};

export const sakshamArchitecture: Diagram = {
  width: 1000,
  height: 600,
  alt: 'Four user roles use a Next.js client. Next.js API routes talk to PostgreSQL through Prisma and to a separate FastAPI recommendation service, which uses vector similarity.',
  nodes: [
    { id: 'roles', x: 30, y: 40, w: 280, h: 130, label: 'Four roles', sub: 'student to employer' },
    { id: 'client', x: 375, y: 40, w: 260, h: 130, label: 'Next.js client', sub: 'role dashboards' },
    { id: 'api', x: 700, y: 40, w: 270, h: 130, label: 'API routes', sub: 'NextAuth sessions', accent: true },
    { id: 'db', x: 700, y: 390, w: 270, h: 130, label: 'PostgreSQL', sub: 'Prisma · pgvector' },
    { id: 'rec', x: 290, y: 390, w: 300, h: 130, label: 'FastAPI service', sub: 'recommendations' },
  ],
  edges: [
    { from: 'roles', to: 'client' },
    { from: 'client', to: 'api' },
    { from: 'api', to: 'db', both: true },
    { from: 'api', to: 'rec', both: true },
    { from: 'rec', to: 'db', dashed: true },
  ],
};

export const resumeArchitecture: Diagram = {
  width: 1000,
  height: 380,
  alt: 'A React and Vite client with live preview talks to an Express 5 API protected by JWT, backed by MongoDB through Mongoose.',
  nodes: [
    { id: 'ui', x: 30, y: 110, w: 270, h: 140, label: 'React client', sub: 'live preview' },
    { id: 'api', x: 365, y: 110, w: 270, h: 140, label: 'Express API', sub: 'JWT middleware', accent: true },
    { id: 'db', x: 700, y: 110, w: 270, h: 140, label: 'MongoDB', sub: 'Mongoose models' },
  ],
  edges: [
    { from: 'ui', to: 'api', both: true },
    { from: 'api', to: 'db', both: true },
  ],
};

export const hackathonPipeline: Diagram = {
  width: 1000,
  height: 420,
  alt: 'A hackathon moves through customizable stages: registration, team formation, ideation, development, evaluation and results.',
  nodes: [
    { id: 'a', x: 30, y: 40, w: 270, h: 110, label: 'Registration' },
    { id: 'b', x: 365, y: 40, w: 270, h: 110, label: 'Team formation' },
    { id: 'c', x: 700, y: 40, w: 270, h: 110, label: 'Ideation' },
    { id: 'd', x: 700, y: 270, w: 270, h: 110, label: 'Development', accent: true },
    { id: 'e', x: 365, y: 270, w: 270, h: 110, label: 'Evaluation' },
    { id: 'f', x: 30, y: 270, w: 270, h: 110, label: 'Results' },
  ],
  edges: [
    { from: 'a', to: 'b' },
    { from: 'b', to: 'c' },
    { from: 'c', to: 'd' },
    { from: 'd', to: 'e' },
    { from: 'e', to: 'f' },
  ],
};
