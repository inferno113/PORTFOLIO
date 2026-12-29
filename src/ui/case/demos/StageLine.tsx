import { useEffect, useRef, useState } from 'react';
import { Arrow } from '../../Arrow';
import { keepInView } from '../keepInView';

/** The platform's ten kinds of stage, and what each is for. */
const KINDS: [string, string][] = [
  ['Registration', 'People sign up'],
  ['Team formation', 'Teams find each other'],
  ['Ideation', 'Ideas on paper'],
  ['Mentoring', 'Help from people who have done it'],
  ['Checkpoint', 'A look at progress'],
  ['Development', 'The long part'],
  ['Evaluation', 'Judges score the work'],
  ['Presentation', 'Teams explain themselves'],
  ['Results', 'Someone wins'],
  ['Custom', 'Whatever this event needs'],
];

const START = [0, 1, 5, 6, 8];
const MOST = 9;

/** An event as a line of stages that can be added, moved and taken out. */
export function StageLine() {
  const [stages, setStages] = useState(START.map((kind, key) => ({ kind, key })));
  const [chosen, setChosen] = useState(2);
  const [nextKey, setNextKey] = useState(START.length);
  const strip = useRef<HTMLOListElement>(null);
  useEffect(() => keepInView(strip.current, strip.current?.children[chosen]), [chosen, stages]);

  const move = (by: -1 | 1): void => {
    const to = chosen + by;
    if (to < 0 || to >= stages.length) return;
    const line = [...stages];
    [line[chosen], line[to]] = [line[to], line[chosen]];
    setStages(line);
    setChosen(to);
  };
  const add = (kind: number): void => {
    if (stages.length >= MOST) return;
    const at = Math.min(chosen + 1, stages.length);
    setStages([...stages.slice(0, at), { kind, key: nextKey }, ...stages.slice(at)]);
    setNextKey(nextKey + 1);
    setChosen(at);
  };
  const remove = (): void => {
    if (stages.length <= 1) return;
    setStages(stages.filter((_, i) => i !== chosen));
    setChosen(Math.max(0, chosen - 1));
  };
  const picked = KINDS[stages[chosen].kind];

  return (
    <div className="demo demo--stages mat">
      <ol className="line" aria-label="The stages of your event" ref={strip}>
        {stages.map(({ kind, key }, i) => (
          <li key={key}>
            <button type="button" aria-pressed={i === chosen} onClick={() => setChosen(i)}>
              <i>
                <b>{i + 1}</b>
              </i>
              {KINDS[kind][0]}
            </button>
          </li>
        ))}
      </ol>
      <div className="line__tools">
        <p role="status">
          <strong>{picked[0]}</strong> {picked[1]}.
        </p>
        <button type="button" className="round" onClick={() => move(-1)} disabled={chosen === 0} aria-label={`Move ${picked[0]} earlier`}>
          <Arrow back />
        </button>
        <button type="button" className="round" onClick={() => move(1)} disabled={chosen === stages.length - 1} aria-label={`Move ${picked[0]} later`}>
          <Arrow />
        </button>
        <button type="button" className="button button--quiet" onClick={remove} disabled={stages.length === 1}>
          Take it out
        </button>
      </div>
      <fieldset>
        <legend>{stages.length >= MOST ? 'That is a long hackathon. Take something out first.' : `Add after ${picked[0]}`}</legend>
        <div className="demo__row">
          {KINDS.map(([name], kind) => (
            <button key={name} type="button" className="chip" disabled={stages.length >= MOST} onClick={() => add(kind)}>
              {name}
            </button>
          ))}
        </div>
      </fieldset>
    </div>
  );
}
