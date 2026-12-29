/** Where to reach Tanishk. */
const contact = {
  email: 'tanishkdeore04@gmail.com',
  linkedin: 'https://www.linkedin.com/in/tanishk-deore-197449314/',
  github: 'https://github.com/inferno113',
  /**
   * Resume link. Put a PDF in public/ and set e.g. './tanishk-deore-resume.pdf',
   * or use a full https:// URL. While empty, no resume button is shown.
   */
  resume: '',
} as const;

/** Identity, landing copy and contact details. Edit freely. */
export const profile = {
  name: 'Tanishk Deore',
  role: 'Software Engineer · Backend & Distributed Systems · Product Builder',

  /**
   * The picture in the frame on the desk. Replace public/photo.jpg with your
   * own; any shape works, and it is cropped to a portrait around the face.
   */
  photo: './photo.jpg',

  landing: {
    heading: ['Every engineer has a story.', 'Mine is written in commits.'],
    supporting:
      "A collection of things I've built, problems I've solved and experiences that shaped the way I engineer.",
    hint: 'Hover over a book, or scroll',
    touchHint: 'Tap a book, or swipe',
  },

  education: {
    institute: 'IIIT Nagpur',
    instituteFull: 'Indian Institute of Information Technology, Nagpur',
    degree: 'B.Tech, Computer Science and Engineering',
    specialization: 'Human-Computer Interaction & Gaming Technology',
    period: 'Aug 2023 – Present',
    /**
     * Left empty on purpose: the two source resumes disagree (9.22 and 9.16).
     * Fill it in, e.g. '9.22', and it appears in the book.
     */
    cgpa: '',
  },

  contact,

  /** The card beside the photograph: two links, worded as they should read. */
  note: {
    heading: '// say hello',
    links: [
      { icon: 'github', label: 'GitHub', text: 'inferno113', url: contact.github },
      { icon: 'linkedin', label: 'LinkedIn', text: 'tanishk-deore', url: contact.linkedin },
    ],
  },
} as const;
