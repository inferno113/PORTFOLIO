import type { PlateId } from './types';

export interface SkillPlate {
  title: string;
  plate: PlateId;
  lead: string;
  /** `text` says where the skill was used; leave it out if there is nothing specific to say. */
  items: { title: string; text?: string }[];
}

/** Two plates make one spread of "The Engineer's Handbook". Keep the count even. */
export const skillPlates: SkillPlate[] = [
  {
    title: 'Languages',
    plate: 'typecase',
    lead: 'The alphabets I write in.',
    items: [
      { title: 'Go', text: 'Backend services and device agents at Privafy' },
      { title: 'TypeScript & JavaScript', text: 'Full-stack products' },
      { title: 'Python', text: 'Services, scripts and algorithms' },
      { title: 'C++', text: 'Algorithms and problem solving' },
      { title: 'SQL · Bash', text: 'Data and automation' },
    ],
  },
  {
    title: 'Backend Engineering',
    plate: 'gears',
    lead: 'Machinery that should run unnoticed.',
    items: [
      { title: 'Node.js · Express', text: 'REST APIs and middleware' },
      { title: 'FastAPI', text: 'Python services, as in Saksham' },
      { title: 'WebSockets', text: 'Live terminal sessions' },
      { title: 'Authentication', text: 'JWT sessions and role-based access' },
    ],
  },
  {
    title: 'Distributed Systems',
    plate: 'network',
    lead: 'Many machines, one conversation.',
    items: [
      { title: 'Microservices', text: 'A feature spanning five of them' },
      { title: 'NATS', text: 'Messaging between services' },
      { title: 'Protocol Buffers', text: 'Contracts between services' },
      { title: 'Concurrency', text: 'Goroutine-based stream bridging' },
      { title: 'mTLS', text: 'Mutual trust between services' },
    ],
  },
  {
    title: 'Infrastructure',
    plate: 'containers',
    lead: 'The ground everything stands on.',
    items: [
      { title: 'Kubernetes', text: 'Downward API and CoreDNS routing' },
      { title: 'Docker', text: 'Packaging services' },
      { title: 'Linux', text: 'Device compliance and system work' },
    ],
  },
  {
    title: 'Databases',
    plate: 'cylinders',
    lead: 'Where the facts are kept.',
    items: [
      { title: 'PostgreSQL', text: 'Relational data, with Prisma' },
      { title: 'MongoDB', text: 'Documents for the resume platform' },
      { title: 'MySQL' },
      { title: 'Redis' },
    ],
  },
  {
    title: 'Frontend Engineering',
    plate: 'browser',
    lead: 'The part people touch.',
    items: [
      { title: 'React', text: 'Live-preview editors and dashboards' },
      { title: 'Next.js', text: 'Saksham and ELEVATE' },
      { title: 'Tailwind CSS', text: 'Interface systems' },
    ],
  },
  {
    title: 'Tools',
    plate: 'instruments',
    lead: 'Kept sharp, and within reach.',
    items: [
      { title: 'Git & GitHub', text: 'Every project in this library' },
      { title: 'Postman', text: 'Testing APIs' },
      { title: 'Figma', text: 'Sketching before building' },
      { title: 'Jira', text: 'Planning work' },
    ],
  },
  {
    title: 'Fundamentals',
    plate: 'tree',
    lead: 'Older than any framework.',
    items: [
      { title: 'Data structures & algorithms', text: '400+ problems on LeetCode and CodeChef' },
      { title: 'Operating systems' },
      { title: 'Computer networks' },
      { title: 'System design', text: 'High-level and low-level' },
    ],
  },
];
