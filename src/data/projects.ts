import { elevateMap, resumeMap, sakshamMap } from './maps';
import type { Project } from './types';

/**
 * Add a project here and it gets its own spread in the book of projects, an entry in
 * that book's contents page, and a page of its own. Nothing else changes.
 *
 * Facts come from the resumes, the code and commit history of each repository, and
 * the live sites. Team projects say which parts were mine, going by the commits.
 * Leave `role` out when unknown: a pencil note is shown instead.
 */
export const projects: Project[] = [
  {
    id: 'saksham',
    name: 'Saksham',
    tagline: 'One place for an internship, from first application to final offer.',
    description:
      'Saksham brings students, faculty mentors, placement cells and employers into one portal, where everyone sees the same application move forward.',
    problem:
      'Coordinating internships across institutions, employers and students is largely manual, and every party keeps its own records.',
    role: 'Front end. I built the public pages, the navigation and the job form, and reworked the student side.',
    part: 'Front end',
    period: 'Aug 2025 – Dec 2025',
    status: 'Winner, Smart India Hackathon 2025',
    contributions: ['Four roles, one shared application', 'Recommendations in FastAPI and pgvector', 'Approvals, interviews and offers'],
    technologies: ['Next.js', 'React', 'TypeScript', 'Python', 'FastAPI', 'PostgreSQL', 'Prisma'],
    results: ['Winning entry, Smart India Hackathon 2025.'],
    figure: { kind: 'image', src: './images/saksham.jpg', alt: 'Saksham landing page' },
    figureCaption: 'The portal’s public landing page',
    links: { live: 'https://sih25-one.vercel.app', github: 'https://github.com/xcurx/sih25' },
    featured: true,
    cloth: '#1d4066',
    screens: [
      { src: './images/saksham-jobs.webp', label: 'Finding a job', alt: 'Saksham’s job list for a student, with counts of open opportunities, filters and sorting' },
      { src: './images/saksham-applications.webp', label: 'Applications', alt: 'A student’s applications in Saksham, with totals and the state of each one' },
      { src: './images/saksham-post-job.webp', label: 'Posting one', alt: 'Saksham’s form for posting a new job' },
      { src: './images/saksham-resources.webp', label: 'Public pages', alt: 'Saksham’s public resources page, with guides for students, institutes and employers' },
    ],
    figures: [
      ['4', 'roles'],
      ['16', 'data models'],
      ['80+', 'API routes'],
      ['384', 'numbers to describe a posting'],
    ],
    shelf: [
      { name: 'Next.js', role: 'Pages and API in one application' },
      { name: 'React', role: 'Four workspaces, and the parts they share' },
      { name: 'TypeScript', role: 'From the database to the button' },
      { name: 'Tailwind CSS', role: 'All of the styling' },
      { name: 'NextAuth', role: 'Sign-in, with sessions that last twenty minutes' },
      { name: 'Prisma', role: 'Sixteen models, and the transactions around them' },
      { name: 'PostgreSQL', role: 'The records and, through pgvector, their meanings' },
      { name: 'Python', role: 'The language of the recommendation service' },
      { name: 'FastAPI', role: 'Matching, kept apart from the website' },
      { name: 'Hugging Face', role: 'Turns postings into embeddings' },
      { name: 'Cloudinary', role: 'Resumes, certificates and pictures' },
      { name: 'Recharts', role: 'The placement charts' },
    ],
    detail: [
      {
        heading: 'Why it exists',
        paragraphs: [
          'An internship involves a student, a faculty mentor, a placement cell and an employer. Each of them keeps their own list, and time and information get lost in the hand-offs.',
          'Saksham puts all four in one portal. An application has one state, everyone looks at the same one, and moving it forward tells the person who needs to act next.',
          'It was built by a team for Smart India Hackathon 2025. It is a prototype, not a government service.',
        ],
      },
      {
        heading: 'How it fits together',
        paragraphs: ['Pick any part to see what it is for, or follow a journey through the system.'],
        map: sakshamMap,
      },
      {
        heading: 'Score a match yourself',
        paragraphs: ['Recommendations are ranked by one formula, and these are its real weights. Change the student and watch the score move.'],
        demo: 'match-score',
      },
      {
        heading: 'What I built',
        paragraphs: ['I worked on the front end, over five days in December 2025. Teammates built the API, the database and the recommendation service.'],
        items: [
          { title: 'The public site', text: 'The mission, institutes, employers and resources pages, with their shared header and footer.' },
          { title: 'Navigation that fits', text: 'A top bar that notices when its links run out of room, and offers arrows to reach the rest.' },
          { title: 'Posting a job', text: 'A redesigned form with searchable pickers for departments and skills. Employers got the same one later.' },
          { title: 'The student side', text: 'Jobs, applications, interviews and recommendations, restyled as one set, with sorting that works.' },
          { title: 'Profiles on any screen', text: 'Seven sections that scroll sideways on a desktop and turn into a menu on a phone.' },
          { title: 'A way in for guests', text: 'The list of public pages that lets visitors look around before they sign in.' },
        ],
      },
      {
        heading: 'What broke, and why',
        fixes: [
          { title: 'Guests were turned away at the door', problem: 'Anyone opening the new landing page was sent straight to the sign-in form. The middleware treated every page as private.', fix: 'A list of public pages, checked before the session is.' },
          { title: 'A sort menu that sorted nothing', problem: 'Students could choose an order, but the list never changed. Choosing “All” in a filter hid every job.', fix: 'The menu now drives the list, and “All” means all.' },
          { title: 'A redirect in the middle of a render', problem: 'The job form sent people without access elsewhere while React was still drawing the page.', fix: 'The redirect moved into an effect, after the page has settled.' },
          { title: 'Seven tabs, one narrow phone', problem: 'The profile squeezed all of its tabs into a fixed grid.', fix: 'A menu on small screens, a scrolling strip on large ones.' },
        ],
      },
      { heading: 'How it ended', paragraphs: ['A year after reaching the final, the second attempt won Smart India Hackathon 2025.'] },
    ],
  },
  {
    id: 'elevate',
    name: 'ELEVATE',
    tagline: 'A whole hackathon in one place, from sign-up to certificate.',
    description:
      'ELEVATE is a platform for hosting and joining virtual hackathons and coding contests, connecting corporate challenges with academic innovation.',
    problem:
      'Companies have real problems and universities have eager builders, but running a hackathon that joins them takes a patchwork of tools.',
    role: 'I built the event calendars, the certificates and the navigation, and redesigned the main screens.',
    part: 'Calendars, certificates, interface',
    period: 'Jan 2026',
    contributions: ['Events made of configurable stages', 'Teams, mentors and judges', 'Coding contests that run real code'],
    technologies: ['Next.js', 'React', 'Tailwind CSS', 'PostgreSQL', 'Prisma', 'Auth.js'],
    figure: { kind: 'image', src: './images/elevate.jpg', alt: 'ELEVATE landing page' },
    figureCaption: 'Landing page, with sample event cards',
    links: {
      live: 'https://abhiyantas-9-22-sdg-9.vercel.app/',
      github: 'https://github.com/xcurx/ABHIYANTAS_9.22_SDG9',
    },
    featured: true,
    cloth: '#5f1c2b',
    screens: [
      { src: './images/elevate-calendar.webp', label: 'Calendar', alt: 'ELEVATE’s hackathon calendar for February 2026, with the stages of several events' },
      { src: './images/elevate-event.webp', label: 'An event', alt: 'The page of a sample hackathon in ELEVATE, with its tracks, team size and key dates' },
      { src: './images/elevate-home.webp', label: 'Landing page', alt: 'ELEVATE’s landing page: Where Industry Meets Academia' },
    ],
    figures: [
      ['3', 'days to build'],
      ['28', 'data models'],
      ['10', 'kinds of stage'],
      ['8', 'contest languages'],
    ],
    shelf: [
      { name: 'Next.js', role: 'Pages, and the server actions behind them' },
      { name: 'React', role: 'Calendars, forms and the contest screens' },
      { name: 'TypeScript', role: 'Shared types from the schema to the page' },
      { name: 'Tailwind CSS', role: 'All of the styling' },
      { name: 'Auth.js', role: 'Google, GitHub or an email and password' },
      { name: 'Prisma', role: 'Twenty-eight models' },
      { name: 'PostgreSQL', role: 'Events, teams, submissions and scores' },
      { name: 'Zod', role: 'Checks every form again on the server' },
      { name: 'Judge0', role: 'Compiles and runs contest code' },
      { name: 'Monaco', role: 'The editor inside a contest' },
      { name: 'html2canvas', role: 'Turns a certificate into a picture' },
    ],
    detail: [
      {
        heading: 'Why it exists',
        paragraphs: [
          'Companies have problems worth solving, and universities are full of people who want to solve them. A hackathon joins the two, but running one takes a patchwork of forms, sheets and chats.',
          'ELEVATE holds the whole event: sign-up, teams, stages, submissions, judging and results. It runs coding contests as well.',
          'We built it in three days, at the end of January 2026.',
        ],
      },
      {
        heading: 'How it fits together',
        paragraphs: ['Pick any part to see what it is for, or follow a journey through the system.'],
        map: elevateMap,
      },
      {
        heading: 'Arrange an event',
        paragraphs: ['Every event is a line of stages, and no two events need the same line. Build one: add stages, move them, take them out.'],
        demo: 'stage-line',
      },
      {
        heading: 'Make yourself a certificate',
        paragraphs: ['Certificates were one of my parts. ELEVATE draws them in the browser and saves them as pictures, without a server. Here is the same idea, bound for this library.'],
        demo: 'certificate',
      },
      {
        heading: 'What I built',
        paragraphs: ['Teammates built sign-in, events and stages, teams, judging and the contest engine.'],
        items: [
          { title: 'Two event calendars', text: 'One for hackathons and one for contests, from the database query to the month on screen.' },
          { title: 'Certificates', text: 'Previewed on the page, drawn out of sight, and saved as a picture that stays sharp in print.' },
          { title: 'One navigation bar', text: 'It replaced eleven copies, each with its own sign-out code.' },
          { title: 'A new look', text: 'The landing page, dashboard, sign-in, hackathon wizard and contest screens, redesigned as one product.' },
          { title: 'A banner for every contest', text: 'A contest without a picture still gets one. It is worked out from its id, so it is always the same one.' },
          { title: 'Pricing and settings', text: 'Two new pages. The settings are a design for now, and do not save yet.' },
        ],
      },
      {
        heading: 'What broke, and why',
        fixes: [
          { title: 'A calendar that did not speak the schema', problem: 'My calendar used names for stages and states that the database does not have, such as “demo day”. A hackathon in progress had no colour or label to go with it.', fix: 'Types, colours and labels now match the database’s own list, one for one.' },
          { title: 'Swallowed by the hero', problem: 'A merge left one element unclosed. The page still drew, but filters and results ended up inside the blue banner at the top.', fix: 'The banner is closed where it should be, and the filters became a bar that stays in reach.' },
          { title: 'Eleven navigation bars', problem: 'Every page carried its own bar, so a small change had to be made eleven times.', fix: 'One wrapper in the layout. Pages no longer know the bar exists.' },
        ],
      },
      {
        heading: 'Where it stands',
        paragraphs: ['Hosting, registering, judging and contests all run. The events on the live site are samples.'],
      },
    ],
  },
  {
    id: 'ai-resume-builder',
    name: 'AI Resume Builder',
    tagline: 'You write. The page takes care of itself.',
    description:
      'A resume platform with a guided builder, a live preview and an AI that rewrites without inventing, so writing and layout happen side by side.',
    problem:
      'Most people write a resume rarely and format it painfully. The structure should come from the tool; the attention should go to the words.',
    role: 'All of it: the client, the API and the AI layer.',
    part: 'All of it',
    period: 'Mar 2026 – Apr 2026',
    contributions: ['Six-section builder with live preview', 'AI rewriting, and import from PDF', 'Four templates, public or private'],
    technologies: ['React', 'Vite', 'Node.js', 'Express', 'MongoDB', 'Gemini', 'Tailwind CSS'],
    figure: { kind: 'image', src: './images/ai-resume-builder.jpg', alt: 'AI Resume Builder landing page headline' },
    figureCaption: 'The product’s opening line',
    links: {
      live: 'https://ai-resume-builder-two-navy.vercel.app/',
      github: 'https://github.com/inferno113/AI-Resume-Builder',
    },
    featured: true,
    cloth: '#1d4a38',
    screens: [
      { src: './images/resume-home.webp', label: 'Landing page', alt: 'AI Resume Builder’s landing page: Build role-ready resumes faster' },
      { src: './images/resume-sign-in.webp', label: 'Sign-in', alt: 'The sign-in page of AI Resume Builder, with a button for a demo account' },
    ],
    figures: [
      ['12', 'API routes'],
      ['4', 'templates'],
      ['10', 'accent colours'],
      ['4', 'AI models in line'],
    ],
    shelf: [
      { name: 'React', role: 'The builder, and a preview that follows every keystroke' },
      { name: 'Vite', role: 'Development and builds' },
      { name: 'Redux Toolkit', role: 'Remembers who is signed in' },
      { name: 'Tailwind CSS', role: 'All of the styling' },
      { name: 'Node.js', role: 'Runs the API' },
      { name: 'Express', role: 'Twelve routes, nine of them behind a login' },
      { name: 'MongoDB', role: 'People and their resumes' },
      { name: 'JWT', role: 'A pass that lasts seven days' },
      { name: 'Gemini', role: 'Rewrites text, and sorts old resumes into fields' },
      { name: 'ImageKit', role: 'Crops photographs around the face' },
    ],
    detail: [
      {
        heading: 'Why it exists',
        paragraphs: [
          'Writing a resume is two jobs at once: deciding what to say, and making it look right. The second keeps interrupting the first.',
          'This builder takes the second job. You write in six short sections, and the page lays itself out beside you. When the words will not come, an AI can rework yours, and is told not to make anything up.',
        ],
      },
      {
        heading: 'How it fits together',
        paragraphs: ['Pick any part to see what it is for, or follow a journey through the system.'],
        map: resumeMap,
      },
      {
        heading: 'Try the builder',
        paragraphs: ['A small working copy. The templates, the colours and the way it scores a resume are the product’s own.'],
        demo: 'resume-preview',
      },
      {
        heading: 'When the model does not listen',
        paragraphs: ['Ask a language model for one plain sentence and you may get two, in a code block, under a heading. This is the clean-up code from the repository, running on this page. Send it something messy.'],
        demo: 'reply-cleaner',
      },
      {
        heading: 'What broke, and why',
        fixes: [
          { title: 'The right route, the wrong name', problem: 'Opening or deleting a resume could not work. The route called the id one thing and the code read another, so it was never there.', fix: 'Both now say resumeId.' },
          { title: 'It worked on my machine', problem: 'Windows does not mind whether a file is called Title or title. The server that builds the site does.', fix: 'Every import now matches its file, letter for letter.' },
          { title: 'Signed out by a refresh', problem: 'A mistyped address and an unexpected “Bearer” in front of the token meant that sessions were lost on every reload.', fix: 'The address is right, and the server accepts the token either way.' },
          { title: 'Cancel meant delete', problem: 'Pressing Cancel in the confirmation box deleted the resume anyway.', fix: 'The answer is now read before anything happens.' },
          { title: 'A website looking for my laptop', problem: 'Without one setting, the deployed site sent its requests to localhost, which is whatever machine the visitor is on.', fix: 'It now falls back to the address it was loaded from.' },
          { title: 'One model, one point of failure', problem: 'A single model’s answer went straight into the parser, and from there into the database.', fix: 'Four models in line, one stricter retry, and a check on every field before anything is saved.' },
        ],
      },
      {
        heading: 'Not there yet',
        paragraphs: ['Resumes are saved by hand, not as you type, and there is no limit yet on how often the AI can be asked.'],
      },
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
    cloth: '#4a3320',
    terminal: ['$ cat STATUS', 'in progress', '$ cat README', 'to be written, once there is something to say', '$ '],
    detail: [
      {
        heading: 'Where it stands',
        paragraphs: ['This project is in progress. It is listed here as current work, not as a finished product.'],
      },
      { heading: 'The problem', pending: 'What this engine is for' },
      { heading: 'Architecture', pending: 'Design notes, once they settle' },
    ],
  },
];
