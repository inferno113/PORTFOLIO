import { useState, type CSSProperties } from 'react';

/** The posting being matched against. A sample. */
const REQUIRED = ['Python', 'SQL', 'React', 'Docker', 'REST APIs'];
const LINES: [string, string[]][] = [
  ['Comfortable with Python and SQL', ['Python', 'SQL']],
  ['Has shipped a React interface', ['React']],
  ['Can work with Docker', ['Docker']],
];

/** Weights and rules as in recommendation-engine/core/engine.py. */
const WEIGHTS = { meaning: 0.4, skills: 0.35, department: 0.15, requirements: 0.1 } as const;
const DEPARTMENTS: [string, number][] = [
  ['The one asked for', 1],
  ['A close relative', 0.8],
  ['Another one', 0],
];
const YEARS: [string, number][] = [
  ['Graduates in 1 to 3 years', 1],
  ['Graduates later', 0.7],
  ['Graduates this year', 0.3],
];

/** The recommendation formula with its inputs in the visitor's hands. */
export function MatchScore() {
  const [meaning, setMeaning] = useState(72);
  const [skills, setSkills] = useState(new Set(['Python', 'SQL']));
  const [department, setDepartment] = useState(0);
  const [year, setYear] = useState(0);

  const parts = {
    meaning: meaning / 100,
    skills: REQUIRED.filter((s) => skills.has(s)).length / REQUIRED.length,
    department: DEPARTMENTS[department][1],
    requirements: LINES.filter(([, needs]) => needs.some((s) => skills.has(s))).length / LINES.length,
  };
  const dropped = parts.department === 0;
  const sum = (Object.keys(WEIGHTS) as (keyof typeof WEIGHTS)[]).reduce((total, k) => total + WEIGHTS[k] * parts[k], 0);
  const score = dropped ? 0 : sum * YEARS[year][1];

  const toggle = (skill: string): void => {
    const next = new Set(skills);
    if (!next.delete(skill)) next.add(skill);
    setSkills(next);
  };

  return (
    <div className="demo demo--match mat">
      <div className="demo__controls">
        <p className="kicker">The posting: Backend intern</p>
        <ul className="demo__lines">
          {LINES.map(([line, needs]) => (
            <li key={line} className={needs.some((s) => skills.has(s)) ? 'is-met' : ''}>
              {line}
            </li>
          ))}
        </ul>
        <fieldset>
          <legend>The student knows</legend>
          <div className="demo__row">
            {REQUIRED.map((skill) => (
              <button key={skill} type="button" className="chip" aria-pressed={skills.has(skill)} onClick={() => toggle(skill)}>
                {skill}
              </button>
            ))}
          </div>
        </fieldset>
        <label className="slider">
          <span>
            How alike the profile and the posting read <b>{meaning}%</b>
          </span>
          <input type="range" min={0} max={100} value={meaning} onChange={(event) => setMeaning(Number(event.target.value))} />
        </label>
        <Choice legend="Department" options={DEPARTMENTS} chosen={department} onChoose={setDepartment} />
        <Choice legend="Year" options={YEARS} chosen={year} onChoose={setYear} />
      </div>
      <div className="demo__result">
        <p className="score" role="status">
          <b>{Math.round(score * 100)}</b>
          <span>{dropped ? 'Left out: the posting is for other departments.' : 'out of 100'}</span>
        </p>
        <dl className="bars">
          <Bar label="Meaning" weight={WEIGHTS.meaning} value={parts.meaning} />
          <Bar label="Skills" weight={WEIGHTS.skills} value={parts.skills} />
          <Bar label="Department" weight={WEIGHTS.department} value={parts.department} />
          <Bar label="Requirements" weight={WEIGHTS.requirements} value={parts.requirements} />
        </dl>
        <code>
          (0.40×{parts.meaning.toFixed(2)} + 0.35×{parts.skills.toFixed(2)} + 0.15×{parts.department.toFixed(2)} + 0.10×{parts.requirements.toFixed(2)}) × {YEARS[year][1].toFixed(1)}
        </code>
        <p className="demo__note">The formula is the engine’s own, for an internship. The service is a teammate’s work; the page its results appear on is mine.</p>
      </div>
    </div>
  );
}

function Choice({ legend, options, chosen, onChoose }: { legend: string; options: [string, number][]; chosen: number; onChoose: (index: number) => void }) {
  return (
    <fieldset>
      <legend>{legend}</legend>
      <div className="demo__row">
        {options.map(([name], i) => (
          <button key={name} type="button" className="chip" aria-pressed={i === chosen} onClick={() => onChoose(i)}>
            {name}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

function Bar({ label, weight, value }: { label: string; weight: number; value: number }) {
  return (
    <div>
      <dt>
        {label} <span>{Math.round(weight * 100)}%</span>
      </dt>
      <dd style={{ '--weight': weight / 0.4, '--full': value } as CSSProperties}>
        <span className="visually-hidden">{Math.round(value * 100)}%</span>
      </dd>
    </div>
  );
}
