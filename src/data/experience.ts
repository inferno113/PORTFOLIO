import { complianceEngine, terminalRelay } from './diagrams';
import { complianceMap, terminalMap } from './maps';
import { titles } from './titles';
import type { Detail } from './types';

export const privafy = {
  company: 'Privafy Technologies',
  title: 'Software Engineering Intern',
  period: 'June 2026 – Present',
  stack: ['Go', 'Linux', 'Kubernetes', 'WebSockets', 'PostgreSQL', 'NATS', 'Protocol Buffers', 'mTLS', 'Docker'],
} as const;

/** Long-form engineering stories, opened from the book of experience. Conceptual on purpose: no internal names or code. */
export const experienceDetails: Detail[] = [
  {
    id: 'live-terminal',
    eyebrow: `${titles.experience} · Privafy`,
    title: 'A Terminal Across Five Services',
    subtitle: 'Remote debugging for cloud services, live over WebSockets.',
    cloth: '#3f3a2f',
    terminal: ['$ connect cloud-service', 'waiting at the rendezvous', 'both ends are here', 'bridged', '$ '],
    hero: { kind: 'diagram', diagram: terminalRelay },
    facts: [
      ['Company', privafy.company],
      ['Role', privafy.title],
      ['Period', privafy.period],
    ],
    figures: [
      ['5', 'microservices'],
      ['2', 'goroutines per session'],
    ],
    stack: [
      { name: 'Go', role: 'The rendezvous service, and a goroutine for each direction' },
      { name: 'WebSockets', role: 'A connection that stays open both ways' },
      { name: 'Kubernetes', role: 'Runs the services, and tells each copy who it is' },
      { name: 'CoreDNS', role: 'Turns an identity into an address' },
    ],
    links: {},
    sections: [
      {
        heading: 'The problem',
        paragraphs: [
          'To debug a cloud service, an engineer needs a shell on it. But neither end can simply dial the other.',
          'The two sides need a place to meet, and that place has to know which connection belongs to which session.',
        ],
      },
      {
        heading: 'Meeting in the middle',
        paragraphs: ['Pick any part to see what it is for, or follow a session as it opens.'],
        map: terminalMap,
      },
      {
        heading: 'Both directions at once',
        paragraphs: ['A terminal is two conversations: what you type, and what comes back. Run a command that keeps talking, then type another before it has finished.'],
        demo: 'terminal',
      },
      {
        heading: 'What I built',
        items: [
          { title: 'The rendezvous', text: 'A concurrent WebSocket service where both ends of a session meet.' },
          { title: 'The bridge', text: 'Goroutines that carry each direction of the stream on its own.' },
          { title: 'The routing', text: 'The Kubernetes Downward API and CoreDNS bring both ends to the same instance.' },
        ],
      },
      { heading: 'The hard part', pending: 'A story about teardown, back-pressure or reconnects' },
      { heading: 'What it changed', paragraphs: ['Engineers can open a shell on a cloud service and debug it remotely, in real time.'] },
    ],
  },
  {
    id: 'compliance-engine',
    eyebrow: `${titles.experience} · Privafy`,
    title: 'The Compliance Engine',
    subtitle: 'Deciding whether a Linux device can be trusted, and remembering the answer safely.',
    status: 'In development',
    cloth: '#23423f',
    terminal: ['$ posture --check', 'evaluating this device', 'comparing with last time', 'state encrypted and stored', '$ '],
    hero: { kind: 'diagram', diagram: complianceEngine },
    facts: [
      ['Company', privafy.company],
      ['Role', privafy.title],
      ['Period', privafy.period],
      ['Platform', 'Linux'],
    ],
    stack: [
      { name: 'Go', role: 'The engine itself' },
      { name: 'Linux', role: 'The devices it looks after' },
      { name: 'AES-GCM', role: 'Encrypts the state kept on the device' },
      { name: 'REST', role: 'Carries results to the cloud' },
      { name: 'Protocol Buffers', role: 'Contracts between services' },
    ],
    links: {},
    sections: [
      {
        heading: 'The problem',
        paragraphs: [
          'An agent on a device restarts, loses its network, and runs on machines nobody is watching.',
          'What it knows about the device has to survive all of that, without being exposed and without quietly going stale.',
        ],
      },
      {
        heading: 'One evaluation',
        paragraphs: ['Pick any part to see what it is for, or follow a check from start to finish.'],
        map: complianceMap,
      },
      {
        heading: 'Give it a bad day',
        paragraphs: ['Most of the design is about what goes wrong. Start a check, then pull the network out, or restart it half way through.'],
        demo: 'compliance-cycle',
      },
      {
        heading: 'What I built',
        items: [
          { title: 'Encrypted persistence', text: 'State is stored on the device with AES-GCM.' },
          { title: 'Restart-safe scheduling', text: 'Evaluations continue correctly after a restart.' },
          { title: 'Change detection', text: 'Results are compared with the last known state.' },
          { title: 'Retry and backoff', text: 'REST synchronisation that puts up with unreliable networks.' },
          { title: 'From interface to cloud', text: 'Compliance data for zero trust access, connected end to end.' },
        ],
      },
      { heading: 'The hard part', paragraphs: ['Joining the two ends surfaced concurrency and Protocol Buffers problems, which were traced and resolved along the way.'], pending: 'The concurrency bug worth writing up' },
    ],
  },
];
