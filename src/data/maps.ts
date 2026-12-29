import { complianceEngine, terminalRelay } from './diagrams';
import type { SystemMap } from './types';

/**
 * The systems behind the projects, each with the journeys worth following.
 * Written from the code in the public repositories: if the code changes, these
 * should too. Nodes sit on a 1200 x 460 sheet, four to a row.
 */

const ROW = { w: 220, h: 118 } as const;
const COLUMN = [20, 330, 640, 960] as const;
const at = (column: 0 | 1 | 2 | 3, row: 0 | 1) => ({ x: COLUMN[column], y: row ? 304 : 38, ...ROW });

export const sakshamMap: SystemMap = {
  width: 1200,
  height: 460,
  alt: 'A browser reaches the API routes through a middleware gate. The routes use PostgreSQL, a separate Python service for recommendations, file storage and Google Meet. The Python service uses hosted models and keeps its vectors in PostgreSQL.',
  nodes: [
    { id: 'browser', ...at(0, 0), label: 'Browser', sub: 'four workspaces' },
    { id: 'gate', ...at(1, 0), label: 'Middleware', sub: 'who may come in' },
    { id: 'api', ...at(2, 0), label: 'API routes', sub: 'the rules live here', accent: true },
    { id: 'db', ...at(3, 0), label: 'PostgreSQL', sub: 'Prisma, pgvector' },
    { id: 'meet', ...at(0, 1), label: 'Google Meet', sub: 'interview links' },
    { id: 'files', ...at(1, 1), label: 'Cloudinary', sub: 'uploaded files' },
    { id: 'engine', ...at(2, 1), label: 'FastAPI', sub: 'recommendations' },
    { id: 'models', ...at(3, 1), label: 'Hugging Face', sub: 'embeddings' },
  ],
  edges: [
    { from: 'browser', to: 'gate' },
    { from: 'gate', to: 'api' },
    { from: 'api', to: 'db', both: true },
    { from: 'api', to: 'engine', both: true },
    { from: 'engine', to: 'models', both: true },
    { from: 'engine', to: 'db', dashed: true },
    { from: 'api', to: 'files' },
    { from: 'api', to: 'meet', dashed: true },
  ],
  about: {
    browser: 'React pages for students, faculty mentors, the placement cell and employers. Each role has its own menu and its own workspace.',
    gate: 'Next.js middleware. It sends guests to the sign-in page and lets the public pages through.',
    api: 'More than eighty route files. They decide who may do what, and move applications, interviews and postings from one state to the next.',
    db: 'Sixteen models reached through Prisma, from students to offers. The pgvector extension stores what each posting means, as numbers.',
    meet: 'When an interview is booked, a small Google Apps Script is asked for a Meet link.',
    files: 'Keeps resumes, certificates and pictures. Uploads are capped at 5 MB.',
    engine: 'A separate Python service that matches people and postings. If it is down, posting a job still works.',
    models: 'A hosted model turns the text of a posting into 384 numbers that stand for its meaning.',
  },
  flows: [
    {
      label: 'From apply to placed',
      steps: [
        { at: 'browser', title: 'A student applies', text: 'They open a posting, choose which of their resumes to send, and apply.', code: 'POST /api/student/apply/[id]' },
        { at: 'api', title: 'Checks come first', text: 'Not already placed. The resume is theirs. The CGPA is high enough, if one is asked for. No earlier application. The deadline has not passed.' },
        { at: 'db', title: 'Saved', text: 'The application is stored, and the employer is notified. A student can also ask their mentor to approve it first.', code: 'mentor_approval_needed → applied' },
        { at: 'browser', title: 'The employer reads', text: 'Opening the student’s profile marks the application as reviewed.', code: 'applied → reviewed' },
        { at: 'api', title: 'An interview is booked', text: 'The employer picks a slot, and a Google Meet link is requested for it.' },
        { at: 'db', title: 'All of it, or none of it', text: 'One transaction creates the interview, shortlists the application and writes the notification. A failure half way leaves nothing behind.', code: 'prisma.$transaction → shortlisted' },
        { at: 'browser', title: 'Placed', text: 'After the interview, the employer accepts. The student is marked as placed, and their internship opens.', code: 'completed → accepted' },
      ],
    },
    {
      label: 'How a match is found',
      steps: [
        { at: 'api', title: 'A posting is approved', text: 'When the placement cell approves a posting, a copy goes to the recommendation service.' },
        { at: 'engine', title: 'Handed to Python', text: 'The matching lives in its own service, away from the website and its dependencies.' },
        { at: 'models', title: 'Words become numbers', text: 'The posting is turned into an embedding: 384 numbers, arranged so that similar meanings sit close together.', code: 'all-MiniLM-L6-v2 → vector(384)' },
        { at: 'db', title: 'Kept beside the data', text: 'pgvector stores them in PostgreSQL, so one database can answer both kinds of question.' },
        { at: 'engine', title: 'A student looks', text: 'Their branch, year and skills become a query too, and the thirty nearest active postings come back.', code: '1 - (embedding <=> query)' },
        { at: 'browser', title: 'Ten, with reasons', text: 'Those thirty are scored again on four things. The best ten are shown, each with why it matched.' },
      ],
    },
    {
      label: 'A company joins',
      steps: [
        { at: 'browser', title: 'A company registers', text: 'A public form asks for the details. Nothing goes live yet.', code: 'pending' },
        { at: 'api', title: 'A person decides', text: 'The placement cell approves or rejects the request. Approval creates the company, and the cell then gives the employer a login.', code: 'pending → approved | rejected' },
        { at: 'db', title: 'A posting starts as a draft', text: 'Whatever the employer writes is saved, but no student can see it.', code: 'draft' },
        { at: 'api', title: 'A second approval', text: 'Only a draft can become active. The route refuses any other move.', code: 'draft → active | rejected' },
        { at: 'browser', title: 'Students hear about it', text: 'Everyone is notified, and the posting appears in the job list until its deadline passes.', code: 'active → closed' },
      ],
    },
  ],
};

export const elevateMap: SystemMap = {
  width: 1200,
  height: 460,
  alt: 'A browser reaches a Next.js server through a middleware check. The server uses PostgreSQL, sign-in with Google or GitHub, and Judge0 to run contest code. Certificates are drawn in the browser itself.',
  nodes: [
    { id: 'browser', ...at(0, 0), label: 'Browser', sub: 'React pages' },
    { id: 'gate', ...at(1, 0), label: 'Middleware', sub: 'checks the session' },
    { id: 'server', ...at(2, 0), label: 'Next.js server', sub: 'server actions', accent: true },
    { id: 'db', ...at(3, 0), label: 'PostgreSQL', sub: '28 models, Prisma' },
    { id: 'certificate', ...at(0, 1), label: 'Certificate', sub: 'drawn off screen' },
    { id: 'oauth', ...at(2, 1), label: 'OAuth', sub: 'Google or GitHub' },
    { id: 'judge', ...at(3, 1), label: 'Judge0', sub: 'runs the code' },
  ],
  edges: [
    { from: 'browser', to: 'gate' },
    { from: 'gate', to: 'server' },
    { from: 'server', to: 'db', both: true },
    { from: 'server', to: 'oauth', both: true },
    { from: 'server', to: 'judge', both: true },
    { from: 'browser', to: 'certificate' },
  ],
  about: {
    browser: 'The pages organisers, participants, judges and mentors work in, with calendars, forms and a code editor.',
    gate: 'Reads the session token on every request, without a trip to the database.',
    server: 'Pages read their data here, and nearly every change goes through a server action that validates it first.',
    db: 'Twenty-eight models: organisations own hackathons and contests, which own stages, teams, submissions and scores.',
    certificate: 'A certificate is laid out where nobody sees it, turned into a picture, and saved. It never leaves the visitor’s machine.',
    oauth: 'People can sign in with Google or GitHub, or with an email and password.',
    judge: 'An outside service that compiles and runs what contestants write, one test case at a time.',
  },
  flows: [
    {
      label: 'Setting up a hackathon',
      steps: [
        { at: 'browser', title: 'Six short steps', text: 'Basic information, schedule, settings, tracks, prizes and a last review.' },
        { at: 'server', title: 'Checked again', text: 'The server validates everything a second time, and makes sure the organiser belongs to the organisation.', code: 'createHackathon()' },
        { at: 'db', title: 'Saved as a draft', text: 'The event is stored with its tracks and prizes. Nobody else can see it yet.', code: 'DRAFT' },
        { at: 'browser', title: 'Stages, in any order', text: 'The organiser adds what this event needs from ten kinds of stage, each with its own dates.' },
        { at: 'server', title: 'Published', text: 'The dates decide what it becomes: open for registration, in progress, or being judged.', code: 'DRAFT → REGISTRATION_OPEN' },
      ],
    },
    {
      label: 'Forming a team',
      steps: [
        { at: 'browser', title: 'Someone registers', text: 'They fill in the form on the event’s page.' },
        { at: 'server', title: 'Room, and time, left?', text: 'The registration window, duplicates and the event’s capacity are checked.' },
        { at: 'db', title: 'In, or waiting', text: 'They are approved at once, unless the organiser asked to approve people by hand.', code: 'APPROVED | PENDING' },
        { at: 'server', title: 'A team begins', text: 'The team and its leader are written in one transaction, so there is never a team without one.' },
        { at: 'browser', title: 'Invitations', text: 'The leader invites another approved participant. The invitation is good for seven days.' },
      ],
    },
    {
      label: 'Sitting a contest',
      steps: [
        { at: 'browser', title: 'Full screen, please', text: 'The contest opens behind a gate that asks for full screen first.' },
        { at: 'server', title: 'Answers stay behind', text: 'Correct options and hidden tests are removed before the questions are sent to the browser.' },
        { at: 'browser', title: 'Writing code', text: 'Contestants write in the same editor VS Code uses, in one of eight languages.' },
        { at: 'judge', title: 'It really runs', text: 'Every test case is run by Judge0, and the output is compared with what was expected.' },
        { at: 'server', title: 'Marked', text: 'Multiple choice is all or nothing. Code earns points for the tests it passes.' },
        { at: 'browser', title: 'The result', text: 'Rank, score and a breakdown. A certificate is one click away.' },
      ],
    },
    {
      label: 'Making a certificate',
      steps: [
        { at: 'browser', title: 'A preview', text: 'The certificate opens on the results page, with the contestant’s name on it.' },
        { at: 'certificate', title: 'Drawn out of sight', text: 'A second copy is laid out off screen at exactly 1000 by 700, whatever the size of the window.' },
        { at: 'certificate', title: 'Turned into a picture', text: 'html2canvas paints it at twice that size, so that it stays sharp in print.', code: 'scale: 2 → 2000 × 1400' },
        { at: 'browser', title: 'Saved', text: 'It downloads as a PNG. No server takes part.' },
      ],
    },
  ],
};

export const resumeMap: SystemMap = {
  width: 1200,
  height: 460,
  alt: 'A React client reaches an Express API through a token check. The API uses MongoDB, an AI service that talks to Gemini, and ImageKit for photographs. The browser prints the finished resume.',
  nodes: [
    { id: 'client', ...at(0, 0), label: 'React client', sub: 'builder and preview' },
    { id: 'gate', ...at(1, 0), label: 'Token check', sub: 'JWT middleware' },
    { id: 'api', ...at(2, 0), label: 'Express API', sub: 'twelve routes', accent: true },
    { id: 'db', ...at(3, 0), label: 'MongoDB', sub: 'users and resumes' },
    { id: 'print', ...at(0, 1), label: 'PDF', sub: 'the browser’s printer' },
    { id: 'photos', ...at(1, 1), label: 'ImageKit', sub: 'photographs' },
    { id: 'ai', ...at(2, 1), label: 'AI service', sub: 'asks, checks, cleans' },
    { id: 'gemini', ...at(3, 1), label: 'Gemini', sub: 'four models in line' },
  ],
  edges: [
    { from: 'client', to: 'gate' },
    { from: 'gate', to: 'api' },
    { from: 'api', to: 'db', both: true },
    { from: 'api', to: 'ai', both: true },
    { from: 'ai', to: 'gemini', both: true },
    { from: 'api', to: 'photos' },
    { from: 'client', to: 'print' },
  ],
  about: {
    client: 'React and Vite. One piece of state holds the open resume, and the preview is drawn from it on every edit.',
    gate: 'Reads the token on every private request and works out who is asking. Resumes are always looked up together with their owner.',
    api: 'Express 5 with twelve routes for accounts, resumes and AI. Nine of them need a login.',
    db: 'Two collections through Mongoose: people, and their resumes.',
    print: 'The finished page is printed by the browser, with everything but the resume hidden. Choosing “Save as PDF” does the rest.',
    photos: 'Crops a photograph around the face, and removes its background if asked.',
    ai: 'The only code that talks to a model, so the key never reaches the browser. It also cleans up what comes back.',
    gemini: 'Google’s models. If the first is over its quota or unavailable, the next one is asked.',
  },
  flows: [
    {
      label: 'Writing a resume',
      steps: [
        { at: 'client', title: 'Type, and watch', text: 'Six sections on one side, the finished page on the other. Every keystroke redraws it.' },
        { at: 'gate', title: 'Who is this?', text: 'Saving sends the token along. It lasts seven days and holds nothing but the user’s id.', code: 'Authorization: Bearer …' },
        { at: 'api', title: 'One request for everything', text: 'Text and photograph arrive together.', code: 'PUT /api/resumes/update' },
        { at: 'photos', title: 'The photograph', text: 'It is cropped to a square around the face, and its background removed if asked.', code: 'w-300,h-300,fo-face' },
        { at: 'db', title: 'Saved', text: 'The resume is updated only if it belongs to the person asking.' },
      ],
    },
    {
      label: 'Rewriting with AI',
      steps: [
        { at: 'client', title: 'A rough draft', text: 'Someone writes a summary or a job description in their own words, and asks for help.' },
        { at: 'api', title: 'Only what is needed', text: 'Just that text is sent, not the whole resume.', code: 'POST /api/ai/enhance-pro-sum' },
        { at: 'ai', title: 'A narrow question', text: 'The prompt asks for one version, in plain text, and says not to invent anything.' },
        { at: 'gemini', title: 'A queue of four', text: 'If a model is over its quota or missing, the next in line gets the same question.' },
        { at: 'ai', title: 'Cleaned up', text: 'Models add code fences, labels and second options anyway. Those are taken off.' },
        { at: 'client', title: 'Back in the field', text: 'The new wording replaces the old. Nothing is stored until the user saves.' },
      ],
    },
    {
      label: 'Importing an old one',
      steps: [
        { at: 'client', title: 'The file stays put', text: 'The text is read out of the PDF in the browser. The file itself is never uploaded.' },
        { at: 'api', title: 'Cut to size', text: 'At most 18,000 characters go any further.', code: 'POST /api/ai/upload-resume' },
        { at: 'gemini', title: 'Sorted into fields', text: 'The model is asked to answer as JSON, in the shape of a resume.' },
        { at: 'ai', title: 'One more chance', text: 'If the answer is not JSON, it is asked once more, in stricter words. After that, it is an error.' },
        { at: 'api', title: 'Nothing taken on trust', text: 'Every field is checked and tidied before it goes near the database.', code: 'normalizeResumeData()' },
        { at: 'db', title: 'Ready to edit', text: 'A new resume is created, and the builder opens on it.' },
      ],
    },
    {
      label: 'Making a PDF',
      steps: [
        { at: 'client', title: 'Download', text: 'The page the visitor has been looking at is already the document.' },
        { at: 'print', title: 'The browser prints it', text: 'A print stylesheet hides the builder and leaves the resume. No PDF library is needed.', code: 'window.print()' },
      ],
    },
  ],
};

export const terminalMap: SystemMap = {
  ...terminalRelay,
  about: {
    eng: 'The person doing the debugging, with a terminal in front of them.',
    rdv: 'A concurrent WebSocket service where both ends of a session meet. One goroutine carries each direction.',
    svc: 'The service being debugged. It connects to the same meeting place, and offers a shell.',
    k8s: 'Part of Kubernetes. It tells a running instance which one it is.',
    dns: 'The cluster’s address book. It helps a session reach the right instance.',
  },
  flows: [
    {
      label: 'Opening a session',
      steps: [
        { at: 'eng', title: 'Someone needs a shell', text: 'An engineer asks for a terminal on a service that is misbehaving.' },
        { at: 'rdv', title: 'They wait at the rendezvous', text: 'Neither side can dial the other, so both connect to a place in the middle.' },
        { at: 'svc', title: 'The service arrives', text: 'It opens its own WebSocket to the same place, for the same session.' },
        { at: 'rdv', title: 'Bridged', text: 'Two goroutines start copying: one from left to right, one from right to left. Neither waits for the other.' },
        { at: 'eng', title: 'A live terminal', text: 'What is typed here runs there, and the output streams back as it happens.' },
      ],
    },
    {
      label: 'Finding the right copy',
      steps: [
        { at: 'k8s', title: 'Which one am I?', text: 'A service runs as several copies. The Downward API tells each one its identity.' },
        { at: 'dns', title: 'And where is that?', text: 'CoreDNS turns an identity into somewhere to connect to.' },
        { at: 'rdv', title: 'Same copy, both ends', text: 'Both halves of a session have to land on the same instance, or they would wait for each other for ever.' },
      ],
    },
  ],
};

export const complianceMap: SystemMap = {
  ...complianceEngine,
  about: {
    sch: 'Decides when the next check is due, and still knows after a restart.',
    eval: 'Looks at the security posture of the device.',
    diff: 'Compares the result with the last known state.',
    store: 'Writes the state to the device, encrypted with AES-GCM.',
    sync: 'Sends results over REST, and tries again when the network does not cooperate.',
    ztna: 'Zero Trust Network Access: it can take the device’s condition into account before letting it in.',
  },
  flows: [
    {
      label: 'One evaluation',
      steps: [
        { at: 'sch', title: 'A check is due', text: 'The schedule wakes the engine.' },
        { at: 'eval', title: 'How is the device?', text: 'Its security posture is evaluated on the spot.' },
        { at: 'diff', title: 'Has anything changed?', text: 'The answer is compared with the one before it.' },
        { at: 'store', title: 'Written down, safely', text: 'State is encrypted before it touches the disk.', code: 'AES-GCM' },
        { at: 'sync', title: 'Reported', text: 'The result goes to the cloud. If nobody answers, the wait before each new try gets longer.', code: 'retry / backoff' },
        { at: 'ztna', title: 'Used', text: 'Decisions about access can now rest on the device’s real condition.' },
      ],
    },
  ],
};
