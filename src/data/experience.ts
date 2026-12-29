import { titles } from './titles';
import { complianceEngine, terminalRelay } from './diagrams';
import type { Detail } from './types';

export const privafy = {
  company: 'Privafy Technologies',
  title: 'Software Engineering Intern',
  period: 'June 2026 – Present',
  stack: ['Go', 'Linux', 'Kubernetes', 'WebSockets', 'PostgreSQL', 'NATS', 'Protocol Buffers', 'mTLS', 'Docker'],
} as const;

/** Long-form engineering stories, opened from the book of experience. */
export const experienceDetails: Detail[] = [
  {
    id: 'live-terminal',
    eyebrow: `${titles.experience} · Privafy`,
    title: 'A Terminal Across Five Services',
    subtitle: 'Remote debugging for cloud services, live over WebSockets.',
    hero: { kind: 'diagram', diagram: terminalRelay },
    heroCaption: 'Conceptual view of the relay',
    facts: [
      ['Company', privafy.company],
      ['Role', privafy.title],
      ['Period', privafy.period],
      ['Scope', '5 microservices'],
    ],
    stack: ['Go', 'WebSockets', 'Kubernetes', 'CoreDNS'],
    links: {},
    sections: [
      {
        heading: 'Overview',
        paragraphs: [
          'A live terminal relay that lets engineers open a remote shell on a cloud service and debug it in real time. The feature spans five microservices.',
        ],
      },
      {
        heading: 'The problem',
        paragraphs: [
          'Neither end of a debugging session can simply dial the other. The two sides need a place to meet, and that place has to know which connection belongs to which session.',
        ],
      },
      {
        heading: 'Implementation',
        items: [
          { title: 'Rendezvous service', text: 'A concurrent WebSocket service where both ends of a session meet.' },
          { title: 'Bidirectional bridging', text: 'Goroutines carry each direction of the stream independently.' },
          { title: 'Routing', text: 'The Kubernetes Downward API and CoreDNS direct a session to the right instance.' },
        ],
      },
      { heading: 'Technical challenges', pending: 'A story about teardown, back-pressure or reconnects' },
      { heading: 'Result', paragraphs: ['Engineers can debug cloud services remotely, in real time.'] },
    ],
  },
  {
    id: 'compliance-engine',
    eyebrow: `${titles.experience} · Privafy`,
    title: 'The Compliance Engine',
    subtitle: 'Deciding whether a Linux device can be trusted, and remembering the answer safely.',
    status: 'In development',
    hero: { kind: 'diagram', diagram: complianceEngine },
    heroCaption: 'One evaluation cycle, simplified',
    facts: [
      ['Company', privafy.company],
      ['Role', privafy.title],
      ['Period', privafy.period],
      ['Platform', 'Linux'],
    ],
    stack: ['Go', 'Linux', 'AES-GCM', 'REST', 'Protocol Buffers'],
    links: {},
    sections: [
      {
        heading: 'Overview',
        paragraphs: [
          'A Go engine that evaluates the security posture of Linux devices and feeds the result into Zero Trust Network Access.',
        ],
      },
      {
        heading: 'The problem',
        paragraphs: [
          'A device agent restarts, loses its network and runs on machines nobody is watching. Posture data has to survive all of that without being exposed or silently going stale.',
        ],
      },
      {
        heading: 'Implementation',
        items: [
          { title: 'Encrypted persistence', text: 'State is stored on the device with AES-GCM.' },
          { title: 'Restart-safe scheduling', text: 'Evaluations continue correctly after a restart.' },
          { title: 'Change detection', text: 'Results are compared with the last known state.' },
          { title: 'Retry and backoff', text: 'REST synchronisation tolerates unreliable networks.' },
        ],
      },
      {
        heading: 'Integrating with ZTNA',
        paragraphs: [
          'Connecting the engine from interface to cloud surfaced concurrency and Protocol Buffers issues, which were traced and resolved along the way.',
        ],
      },
      { heading: 'Technical challenges', pending: 'The concurrency bug worth writing up' },
    ],
  },
];
