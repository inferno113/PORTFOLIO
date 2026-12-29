import { complianceEngine, terminalRelay } from './diagrams';
import { privafy } from './experience';
import { profile } from './profile';
import { projects } from './projects';
import { skillPlates, type SkillPlate } from './skills';
import { titles } from './titles';
import type { Action, Block, Book, Page, Project, Spread } from './types';

const { education, contact } = profile;

// ---------------------------------------------------------------------------
// Generated spreads
// ---------------------------------------------------------------------------

function projectActions(project: Project): Action[] {
  const actions: Action[] = [{ kind: 'detail', label: 'Explore in detail', id: project.id }];
  if (project.links.live) actions.push({ kind: 'href', label: 'Live', url: project.links.live });
  if (project.links.github) actions.push({ kind: 'href', label: 'GitHub', url: project.links.github });
  return actions;
}

function projectSpread(project: Project, index: number): Spread {
  const number = String(index + 1).padStart(2, '0');
  const left: Block[] = [
    { type: 'label', text: `Project ${number}` },
    { type: 'space', h: 22 },
    { type: 'title', text: project.name, size: project.name.length > 14 ? 92 : 128 },
    { type: 'lead', text: project.tagline },
    { type: 'rule', short: true },
    { type: 'text', text: project.description, dropCap: true },
  ];
  if (project.problem) left.push({ type: 'space', h: 14 }, { type: 'label', text: 'The problem' }, { type: 'text', text: project.problem });
  left.push({ type: 'space', h: 14 }, { type: 'label', text: 'My role' });
  left.push(project.role ? { type: 'text', text: project.role } : { type: 'note', text: 'role notes to follow' });

  const right: Block[] = [
    { type: 'figure', figure: project.figure, h: project.figure.kind === 'image' ? 390 : 520, caption: project.figureCaption, tilt: index % 2 ? 1.1 : -1.1, frame: project.figure.kind === 'image' },
  ];
  if (project.status) right.push({ type: 'script', text: project.status, size: 54, tilt: 0 });
  if (project.contributions.length) right.push({ type: 'label', text: 'Inside' }, { type: 'list', items: project.contributions.map((title) => ({ title })) });
  if (project.technologies.length) right.push({ type: 'space', h: 8 }, { type: 'label', text: 'Set in' }, { type: 'tags', items: project.technologies });
  right.push({ type: 'actions', items: projectActions(project) });

  return { title: project.name, left: { blocks: left }, right: { blocks: right } };
}

function platePage(plate: SkillPlate, index: number): Page {
  return {
    blocks: [
      { type: 'label', text: `Plate ${index + 1}` },
      { type: 'figure', figure: { kind: 'plate', plate: plate.plate }, h: 320 },
      { type: 'title', text: plate.title, size: 78 },
      { type: 'lead', text: plate.lead, size: 36 },
      { type: 'rule' },
      { type: 'list', items: plate.items },
    ],
  };
}

const skillSpreads: Spread[] = [];
for (let i = 0; i + 1 < skillPlates.length; i += 2) {
  skillSpreads.push({
    title: `${skillPlates[i].title} & ${skillPlates[i + 1].title}`,
    left: platePage(skillPlates[i], i),
    right: platePage(skillPlates[i + 1], i + 1),
  });
}

const contactActions: Action[] = [
  { kind: 'href', label: 'Email', url: `mailto:${contact.email}` },
  { kind: 'href', label: 'LinkedIn', url: contact.linkedin },
  { kind: 'href', label: 'GitHub', url: contact.github },
];
if (contact.resume) contactActions.push({ kind: 'href', label: 'Resume', url: contact.resume });

const educationFacts: [string, string][] = [
  ['Institute', education.institute],
  ['Period', education.period],
  ['Focus', education.specialization],
];
if (education.cgpa) educationFacts.push(['CGPA', education.cgpa]);

// ---------------------------------------------------------------------------
// The six books. Order here is order on the desk.
// ---------------------------------------------------------------------------

export const books: Book[] = [
  {
    id: 'author',
    numeral: 'I',
    title: titles.about,
    category: 'About me',
    description: 'Who I am, what I study and why I build.',
    cover: { art: 'author', mark: '</>', binding: 'leather', cloth: '#6a3517', band: '#3a1d0f', ink: '#e6d6b4', foil: '#e6bb6a', endpaper: '#3c2016' },
    scale: 0.94,
    thickness: 0.36,
    spreads: [
      {
        title: 'Introduction',
        left: {
          tone: 'tinted',
          blocks: [
            { type: 'label', text: 'Readme' },
            { type: 'space', h: 150 },
            { type: 'title', text: 'Hello,\nI’m Tanishk.', size: 148 },
            { type: 'space', h: 20 },
            { type: 'rule', short: true },
            { type: 'lead', text: 'A software engineer who likes the parts of a system nobody sees, and the products everybody does.' },
            { type: 'script', text: 'Nagpur, India', size: 74, at: { x: 100, y: 1110, w: 800 } },
          ],
        },
        right: {
          blocks: [
            { type: 'figure', figure: { kind: 'plate', plate: 'monogram' }, h: 400 },
            { type: 'space', h: 10 },
            { type: 'text', dropCap: true, text: 'I study computer science at IIIT Nagpur and work on backend and security systems at Privafy, mostly in Go, on Linux, across services that have to agree with one another.' },
            { type: 'text', text: 'Outside that I build whole products: an internship portal that won Smart India Hackathon, a hackathon platform, a resume builder. Case studies and pitching taught me to ask who a thing is for before asking how it works.' },
            { type: 'text', text: 'This library holds the work so far. Read it in any order.' },
          ],
        },
      },
      {
        title: 'Education & interests',
        left: {
          blocks: [
            { type: 'label', text: 'Education' },
            { type: 'space', h: 26 },
            { type: 'title', text: 'Learning how machines think, and how people do.', size: 88 },
            { type: 'space', h: 14 },
            { type: 'lead', text: education.degree },
            { type: 'space', h: 10 },
            { type: 'facts', rows: educationFacts },
            { type: 'space', h: 26 },
            { type: 'text', text: 'A specialisation in human-computer interaction sits beside the systems coursework. One asks what the machine can do; the other asks whether anyone would want it to.' },
          ],
        },
        right: {
          blocks: [
            { type: 'space', h: 70 },
            { type: 'label', text: 'Interests' },
            { type: 'space', h: 10 },
            {
              type: 'list',
              numbered: true,
              items: [
                { title: 'Distributed systems', text: 'Services, streams and the space between them' },
                { title: 'Security engineering', text: 'Device posture and zero trust' },
                { title: 'Developer tools', text: 'Making hard debugging a little easier' },
                { title: 'Applied AI', text: 'Useful inside a product, not beside it' },
                { title: 'Product building', text: 'Zero to one, with real users in mind' },
              ],
            },
          ],
        },
      },
      {
        title: 'Philosophy & timeline',
        left: {
          tone: 'tinted',
          blocks: [
            { type: 'space', h: 190 },
            { type: 'quote', text: 'Understand the problem until the solution looks obvious. Then build it so the next person can say the same.', size: 82 },
            { type: 'space', h: 26 },
            { type: 'rule', short: true },
            { type: 'text', text: 'What I am heading towards: backend and distributed systems work, close enough to the product to know why it matters.' },
          ],
        },
        right: {
          blocks: [
            { type: 'label', text: 'So far' },
            { type: 'space', h: 26 },
            {
              type: 'timeline',
              items: [
                { when: '2023', title: 'Joined IIIT Nagpur', text: 'Computer Science and Engineering' },
                { when: '2024', title: 'Smart India Hackathon, finalist', text: 'The first attempt' },
                { when: '2024', title: 'Lead, Pitchers', text: 'E-Cell, IIIT Nagpur' },
                { when: '2025', title: 'Smart India Hackathon, winner', text: 'With Saksham' },
                { when: '2026', title: 'Privafy Technologies', text: 'Software engineering intern' },
              ],
            },
            { type: 'script', text: 'to be continued', size: 70, align: 'right' },
          ],
        },
      },
    ],
  },
  {
    id: 'workshop',
    numeral: 'II',
    title: titles.projects,
    category: 'Projects',
    description: 'Things I have built, why they exist and how they work.',
    cover: { art: 'workshop', mark: '$_', binding: 'linen', cloth: '#123a78', band: '#7a4522', ink: '#9dbdda', foil: '#e8cd96', endpaper: '#142c52' },
    scale: 1.02,
    thickness: 0.46,
    spreads: [
      {
        title: 'Contents',
        left: {
          tone: 'tinted',
          blocks: [
            { type: 'label', text: 'Build log' },
            { type: 'space', h: 170 },
            { type: 'title', text: 'Built,\nbroken,\nshipped.', size: 160 },
            { type: 'space', h: 16 },
            { type: 'rule', short: true },
            { type: 'lead', text: 'Selected projects, with the reasoning left in.' },
          ],
        },
        right: {
          blocks: [
            { type: 'label', text: 'Contents' },
            { type: 'space', h: 30 },
            {
              type: 'list',
              numbered: true,
              items: projects.map((p, i) => ({ title: p.name, text: p.tagline, action: { kind: 'spread', label: p.name, spread: i + 1 } })),
            },
          ],
        },
      },
      ...projects.map(projectSpread),
    ],
  },
  {
    id: 'milestones',
    numeral: 'III',
    title: titles.achievements,
    category: 'Achievements',
    description: 'Hackathons, case studies and the teams behind them.',
    cover: { art: 'milestones', mark: 'v1', binding: 'leather', cloth: '#6d1220', band: '#330a11', ink: '#f0d9a8', foil: '#ecc26a', endpaper: '#4a0f1b' },
    scale: 1.08,
    thickness: 0.4,
    spreads: [
      {
        title: 'Smart India Hackathon',
        left: {
          tone: 'tinted',
          blocks: [
            { type: 'label', text: 'Smart India Hackathon' },
            { type: 'space', h: 110 },
            { type: 'numeral', text: '1st', size: 560 },
            { type: 'space', h: 20 },
            { type: 'title', text: 'Winner, 2025', size: 96, italic: true },
            { type: 'rule', short: true },
            { type: 'lead', text: 'A year after reaching the final, we went back.' },
          ],
        },
        right: {
          blocks: [
            { type: 'figure', figure: { kind: 'image', src: './images/saksham.jpg', alt: 'Saksham landing page' }, h: 400, caption: 'Saksham, the winning project', tilt: 1.4, frame: true },
            { type: 'space', h: 10 },
            { type: 'timeline', items: [
              { when: '2024', title: 'Finalist', text: 'First attempt' },
              { when: '2025', title: 'Winner', text: 'With an internship and training platform' },
            ] },
            { type: 'text', text: 'Four user roles, more than fifteen modules, and a separate service for recommendations and mock interviews.' },
            { type: 'actions', items: [{ kind: 'detail', label: 'Explore in detail', id: 'sih-2025' }] },
          ],
        },
      },
      {
        title: 'Case studies',
        left: {
          blocks: [
            { type: 'label', text: 'Eureka · IIT BHU' },
            { type: 'space', h: 40 },
            { type: 'figure', figure: { kind: 'plate', plate: 'laurel' }, h: 430 },
            { type: 'title', text: 'First of two hundred', size: 100, align: 'center' },
            { type: 'space', h: 6 },
            { type: 'text', text: 'Winner of the Eureka Case Study Competition at IIT BHU, placed first among more than 200 teams.' },
          ],
        },
        right: {
          blocks: [
            { type: 'label', text: 'NationBuilding', align: 'right' },
            { type: 'space', h: 60 },
            { type: 'numeral', text: '41,000+', size: 262 },
            { type: 'lead', text: 'teams entered.' },
            { type: 'space', h: 50 },
            { type: 'rule' },
            { type: 'space', h: 20 },
            { type: 'facts', rows: [['Overall', 'Among the top 50 teams'], ['Zonal finals', 'Top 3']] },
            { type: 'space', h: 26 },
            { type: 'text', text: 'Case studies are engineering with different constraints: find the real problem, defend a decision, and explain it in the time you are given.' },
          ],
        },
      },
      {
        title: 'Hackathons & leadership',
        left: {
          blocks: [
            { type: 'label', text: 'Also on the wall' },
            { type: 'space', h: 40 },
            { type: 'numeral', text: '2nd', size: 330 },
            { type: 'title', text: 'Innovation Oasis', size: 72, italic: true },
            { type: 'text', text: 'Second place among more than 100 teams.' },
            { type: 'space', h: 30 },
            { type: 'rule' },
            { type: 'space', h: 26 },
            { type: 'title', text: 'Central India Hackathon', size: 72, italic: true },
            { type: 'text', text: 'Finalist, from a field of more than 800 teams.' },
          ],
        },
        right: {
          tone: 'tinted',
          blocks: [
            { type: 'label', text: 'Leadership' },
            { type: 'space', h: 130 },
            { type: 'title', text: 'Pitchers', size: 150 },
            { type: 'lead', text: 'E-Cell, IIIT Nagpur · Lead, 2024 – 2025' },
            { type: 'space', h: 20 },
            { type: 'facts', rows: [['Teams', '100+'], ['Organisers', '12 members'], ['Shortlisted', '15 startups']] },
            { type: 'space', h: 26 },
            { type: 'text', text: 'I led the planning of a startup pitching platform and set the criteria used to judge it.' },
            { type: 'actions', items: [{ kind: 'detail', label: 'Explore in detail', id: 'pitchers' }] },
          ],
        },
      },
      {
        title: 'Practice & certification',
        left: {
          tone: 'tinted',
          blocks: [
            { type: 'label', text: 'Practice' },
            { type: 'space', h: 220 },
            { type: 'numeral', text: '400+', size: 420 },
            { type: 'lead', text: 'algorithm problems solved on LeetCode and CodeChef.' },
          ],
        },
        right: {
          blocks: [
            { type: 'label', text: 'Certification' },
            { type: 'space', h: 220 },
            { type: 'title', text: 'Fundamentals of Accelerated Computing with CUDA Python', size: 88 },
            { type: 'rule', short: true },
            { type: 'lead', text: 'NVIDIA' },
          ],
        },
      },
    ],
  },
  {
    id: 'handbook',
    numeral: 'IV',
    title: titles.skills,
    category: 'Skills',
    description: 'The stack I reach for, illustrated like a field guide.',
    cover: { art: 'handbook', mark: '{ }', binding: 'linen', cloth: '#1f4a37', band: '#a58f62', ink: '#b4d0ac', foil: '#e6c983', endpaper: '#123527' },
    scale: 0.98,
    thickness: 0.52,
    spreads: skillSpreads,
  },
  {
    id: 'field-notes',
    numeral: 'V',
    title: titles.experience,
    category: 'Experience',
    description: 'Backend engineering at Privafy, written up from the inside.',
    cover: { art: 'fieldnotes', mark: '>_', binding: 'linen', cloth: '#4a4136', band: '#70431d', ink: '#c9b791', foil: '#e2b45c', endpaper: '#241f1b' },
    scale: 0.92,
    thickness: 0.42,
    spreads: [
      {
        title: 'Privafy Technologies',
        left: {
          tone: 'tinted',
          blocks: [
            { type: 'label', text: privafy.period },
            { type: 'space', h: 150 },
            { type: 'title', text: 'Notes from production', size: 146 },
            { type: 'rule', short: true },
            { type: 'lead', text: `${privafy.title}, ${privafy.company}` },
            { type: 'space', h: 20 },
            { type: 'tags', items: [...privafy.stack] },
          ],
        },
        right: {
          blocks: [
            { type: 'space', h: 60 },
            { type: 'text', dropCap: true, text: 'Privafy is where classroom systems met real ones. The work is backend engineering in Go, on Linux and Kubernetes, with security running through all of it.' },
            { type: 'space', h: 20 },
            { type: 'label', text: 'Entries' },
            {
              type: 'list',
              numbered: true,
              items: [
                { title: 'A terminal across five services', text: 'Live remote debugging', action: { kind: 'spread', label: 'A terminal across five services', spread: 1 } },
                { title: 'The compliance engine', text: 'Posture evaluation on Linux', action: { kind: 'spread', label: 'The compliance engine', spread: 2 } },
                { title: 'The uninstall that wouldn’t', text: 'A macOS fix, shipped', action: { kind: 'spread', label: 'The uninstall that wouldn’t', spread: 3 } },
                { title: 'Zero trust, end to end', text: 'From interface to cloud', action: { kind: 'spread', label: 'Zero trust, end to end', spread: 3 } },
              ],
            },
          ],
        },
      },
      {
        title: 'A terminal across five services',
        left: {
          blocks: [
            { type: 'label', text: 'Entry one' },
            { type: 'space', h: 26 },
            { type: 'title', text: 'A terminal across five services', size: 102 },
            { type: 'rule', short: true },
            { type: 'text', dropCap: true, text: 'To debug a cloud service, an engineer needs a shell on it. I built a live terminal relay across five microservices that provides one, in real time, over WebSockets.' },
            { type: 'text', text: 'At its centre is a rendezvous service. Both ends of a session connect to it, and goroutines carry each direction of the conversation.' },
          ],
        },
        right: {
          blocks: [
            { type: 'space', h: 40 },
            { type: 'figure', figure: { kind: 'diagram', diagram: terminalRelay }, h: 480, caption: 'The relay, simplified' },
            { type: 'space', h: 20 },
            { type: 'list', items: [
              { title: 'Concurrent by design', text: 'Goroutine-based bidirectional bridging' },
              { title: 'Routed by the cluster', text: 'Kubernetes Downward API and CoreDNS' },
            ] },
            { type: 'actions', items: [{ kind: 'detail', label: 'Explore in detail', id: 'live-terminal' }] },
          ],
        },
      },
      {
        title: 'The compliance engine',
        left: {
          blocks: [
            { type: 'figure', figure: { kind: 'diagram', diagram: complianceEngine }, h: 560, caption: 'One evaluation cycle' },
            { type: 'space', h: 20 },
            { type: 'facts', rows: [
              ['At rest', 'AES-GCM encrypted persistence'],
              ['On restart', 'Scheduling picks up safely'],
              ['On change', 'Diff detection'],
              ['On failure', 'Retry with backoff'],
            ] },
          ],
        },
        right: {
          blocks: [
            { type: 'label', text: 'Entry two' },
            { type: 'space', h: 26 },
            { type: 'title', text: 'Can this device be trusted?', size: 108 },
            { type: 'rule', short: true },
            { type: 'text', dropCap: true, text: 'The Linux compliance engine answers that question. Written in Go, it evaluates a device’s security posture, stores the answer encrypted and keeps the cloud informed.' },
            { type: 'text', text: 'Most of the design is about bad days: restarts, dropped networks and state that must never leak or go quietly stale.' },
            { type: 'actions', items: [{ kind: 'detail', label: 'Explore in detail', id: 'compliance-engine' }] },
          ],
        },
      },
      {
        title: 'Shipping & growing',
        left: {
          blocks: [
            { type: 'label', text: 'Entry three' },
            { type: 'space', h: 26 },
            { type: 'title', text: 'The uninstall that wouldn’t', size: 104 },
            { type: 'rule', short: true },
            { type: 'text', dropCap: true, text: 'A service on macOS refused to uninstall cleanly. Finding out why meant debugging at the level of the operating system rather than the application.' },
            { type: 'text', text: 'The fix, part diagnosis and part scripting, shipped to production.' },
            { type: 'script', text: 'shipped', size: 104, tilt: -6 },
          ],
        },
        right: {
          tone: 'tinted',
          blocks: [
            { type: 'label', text: 'Entry four' },
            { type: 'space', h: 26 },
            { type: 'title', text: 'Zero trust, end to end', size: 104 },
            { type: 'rule', short: true },
            { type: 'text', text: 'Connecting compliance data from the interface to the cloud for Zero Trust Network Access meant resolving concurrency and Protocol Buffers issues along the way.' },
            { type: 'text', text: 'Alongside it, a proof of concept evaluated what the Bitdefender EDR SDK can do in practice.' },
            { type: 'space', h: 24 },
            { type: 'quote', text: 'Production is a patient teacher. It repeats itself until you listen.', size: 58 },
          ],
        },
      },
    ],
  },
  {
    id: 'next-chapter',
    numeral: 'VI',
    title: titles.contact,
    category: 'Contact',
    description: 'This one is still blank. Let’s write it together.',
    cover: { art: 'nextchapter', mark: '+1', binding: 'leather', cloth: '#1a2a66', band: '#0d1226', ink: '#c3cdea', foil: '#efd9a8', endpaper: '#0e1730' },
    scale: 1.05,
    thickness: 0.34,
    spreads: [
      {
        title: 'An invitation',
        left: {
          tone: 'tinted',
          blocks: [
            { type: 'label', text: titles.contact },
            { type: 'space', h: 170 },
            { type: 'title', text: 'What should we build?', size: 160 },
            { type: 'rule', short: true },
            { type: 'lead', text: 'If you have an engineering role, a difficult system or an idea at zero, I would like to hear about it.' },
          ],
        },
        right: {
          blocks: [
            { type: 'figure', figure: { kind: 'plate', plate: 'envelope' }, h: 380 },
            { type: 'label', text: 'Write to me' },
            { type: 'text', text: contact.email },
            { type: 'rule' },
            { type: 'facts', rows: [['Based in', 'Nagpur, India'], ['Work', 'Backend, distributed systems, products']] },
            { type: 'space', h: 16 },
            { type: 'actions', items: contactActions },
            ...(contact.resume ? [] : [{ type: 'note', text: 'resume available on request' } as Block]),
          ],
        },
      },
      {
        title: 'A blank page',
        left: {
          blocks: [
            { type: 'space', h: 360 },
            { type: 'quote', text: 'Thank you for reading this far.', size: 96 },
            { type: 'space', h: 10 },
            { type: 'script', text: profile.name, size: 110 },
          ],
        },
        right: {
          blocks: [
            { type: 'space', h: 520 },
            { type: 'script', text: 'this page is yours', size: 88, align: 'center' },
            { type: 'space', h: 40 },
            { type: 'actions', items: [{ kind: 'href', label: 'Begin a conversation', url: `mailto:${contact.email}` }] },
          ],
        },
      },
    ],
  },
];

export const bookById = (id: string): Book | undefined => books.find((b) => b.id === id);
