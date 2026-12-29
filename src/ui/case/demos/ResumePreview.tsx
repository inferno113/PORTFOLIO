import { useState, type CSSProperties } from 'react';
import { profile } from '../../../data/profile';

/** The product's own choices: four templates and ten accent colours. */
const TEMPLATES = ['Classic', 'Modern', 'Minimal', 'Minimal + Image'] as const;
const ACCENTS: [string, string][] = [
  ['Blue', '#3B82F6'],
  ['Red', '#EF4444'],
  ['Green', '#10B981'],
  ['Yellow', '#F59E0B'],
  ['Purple', '#8B5CF6'],
  ['Pink', '#EC4899'],
  ['Indigo', '#6366F1'],
  ['Teal', '#14B8A6'],
  ['Gray', '#6B7280'],
  ['Black', '#1F2937'],
];

const FIELDS = [
  ['name', 'Full name', 'Your name'],
  ['email', 'Email', 'you@example.com'],
  ['summary', 'Summary', 'One or two lines about you'],
  ['experience', 'Experience', 'Role, company'],
  ['education', 'Education', 'Degree, institution'],
  ['project', 'Project', 'Something you built'],
  ['skills', 'Skills', 'At least three, with commas'],
] as const;

type Fields = Record<(typeof FIELDS)[number][0], string>;

/** A small working copy of the builder: the page follows every keystroke, and the score uses the product's own six checks. */
export function ResumePreview() {
  const [fields, setFields] = useState<Fields>({
    name: profile.name,
    email: profile.contact.email,
    summary: 'Software engineer who builds backends, and the products around them.',
    experience: '',
    education: `${profile.education.degree}, ${profile.education.institute}`,
    project: '',
    skills: 'React, Node.js',
  });
  const [template, setTemplate] = useState(0);
  const [accent, setAccent] = useState(0);

  const skills = fields.skills.split(',').map((s) => s.trim()).filter(Boolean);
  const checks: [string, boolean][] = [
    ['Name and email', Boolean(fields.name.trim() && fields.email.trim())],
    ['A summary', Boolean(fields.summary.trim())],
    ['Some experience', Boolean(fields.experience.trim())],
    ['Education', Boolean(fields.education.trim())],
    ['A project', Boolean(fields.project.trim())],
    ['Three skills', skills.length >= 3],
  ];
  const score = Math.round((checks.filter(([, done]) => done).length / checks.length) * 100);
  const missing = checks.filter(([, done]) => !done).map(([what]) => what.toLowerCase());

  return (
    <div className="demo demo--resume mat">
      <form className="demo__controls" onSubmit={(event) => event.preventDefault()}>
        {FIELDS.map(([key, label, placeholder]) => (
          <label key={key}>
            <span>{label}</span>
            <input value={fields[key]} placeholder={placeholder} maxLength={140} autoComplete="off" onChange={(event) => setFields({ ...fields, [key]: event.target.value })} />
          </label>
        ))}
        <div className="demo__row" role="group" aria-label="Template">
          {TEMPLATES.map((name, i) => (
            <button key={name} type="button" className="chip" aria-pressed={i === template} onClick={() => setTemplate(i)}>
              {name}
            </button>
          ))}
        </div>
        <div className="demo__row" role="group" aria-label="Accent colour">
          {ACCENTS.map(([name, value], i) => (
            <button key={name} type="button" className="swatch" style={{ background: value }} aria-label={name} aria-pressed={i === accent} onClick={() => setAccent(i)} />
          ))}
        </div>
      </form>
      <div className="demo__result">
        <div className={`sheet sheet--${template}`} style={{ '--accent': ACCENTS[accent][1] } as CSSProperties} aria-label="Resume preview">
          <div className="sheet__head">
            {template === 3 && <span className="sheet__photo" aria-hidden="true" />}
            <div>
              <strong>{fields.name || 'Your name'}</strong>
              <span>{fields.email || 'you@example.com'}</span>
            </div>
          </div>
          {fields.summary && <Part title="Summary">{fields.summary}</Part>}
          {fields.experience && <Part title="Experience">{fields.experience}</Part>}
          {fields.education && <Part title="Education">{fields.education}</Part>}
          {fields.project && <Part title="Projects">{fields.project}</Part>}
          {skills.length > 0 && <Part title="Skills">{skills.join(' · ')}</Part>}
        </div>
        <p className="meter" style={{ '--full': score / 100 } as CSSProperties} role="status">
          <b>{score}% complete</b>
          <i aria-hidden="true" />
          <span>{missing.length ? `Still to add: ${missing.join(', ')}.` : 'All six checks pass.'}</span>
        </p>
      </div>
    </div>
  );
}

function Part({ title, children }: { title: string; children: string }) {
  return (
    <div className="sheet__part">
      <em>{title}</em>
      <p>{children}</p>
    </div>
  );
}
