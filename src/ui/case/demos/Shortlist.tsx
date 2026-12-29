import { useState } from 'react';

const ROUNDS = [
  { name: 'Registration', left: 100, text: 'More than a hundred teams signed up to pitch.' },
  { name: 'Shortlist', left: 15, text: 'Fifteen startups were left after screening against one set of criteria.' },
] as const;

/** Every dot is a team. Which ones stay lit is only for show. */
export function Shortlist() {
  const [round, setRound] = useState(0);
  const { left, text } = ROUNDS[round];
  return (
    <div className="demo demo--shortlist mat">
      <div className="demo__row" role="group" aria-label="Round">
        {ROUNDS.map(({ name }, i) => (
          <button key={name} type="button" className="chip" aria-pressed={i === round} onClick={() => setRound(i)}>
            {name}
          </button>
        ))}
      </div>
      <div className="teams" aria-hidden="true">
        {Array.from({ length: 100 }, (_, i) => (
          <i key={i} className={left === 100 || (i * 37 + 5) % 100 < left ? '' : 'is-out'} style={{ transitionDelay: `${((i * 61) % 100) * 6}ms` }} />
        ))}
      </div>
      <p className="demo__answer" role="status">
        <b>{left === 100 ? '100+' : left}</b> {text}
      </p>
    </div>
  );
}
