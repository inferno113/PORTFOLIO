import { useEffect, useRef, useState } from 'react';

const STAGES = ['Schedule', 'Evaluate', 'Compare', 'Encrypt and store', 'Sync'] as const;
const BEAT_MS = 950;

interface Run {
  stage: number;
  /** Failed deliveries so far. */
  tries: number;
  running: boolean;
}

const IDLE: Run = { stage: 0, tries: 0, running: false };

/** A model of the engine's bad days. It shows the ideas, and is not the product's code. */
export function ComplianceCycle() {
  const [run, setRun] = useState(IDLE);
  const [offline, setOffline] = useState(false);
  const [changed, setChanged] = useState(true);
  const [log, setLog] = useState<string[]>(['Waiting for the next scheduled check.']);
  // The timer reads the switches as they are when it fires, not as they were when it was set.
  const world = useRef({ offline, changed });
  world.current = { offline, changed };

  const say = (line: string): void => setLog((lines) => [line, ...lines].slice(0, 5));

  useEffect(() => {
    if (!run.running) return;
    const { stage, tries } = run;
    const wait = stage === 4 && tries ? BEAT_MS * Math.min(2 ** (tries - 1), 8) : BEAT_MS;
    const timer = setTimeout(() => {
      if (stage === 0) {
        say('Evaluating the device’s security posture.');
        setRun({ ...run, stage: 1 });
      } else if (stage === 1) {
        say('Comparing with the last known state.');
        setRun({ ...run, stage: 2 });
      } else if (stage === 2) {
        if (!world.current.changed) {
          say('Nothing has changed since last time. Back to waiting.');
          setRun(IDLE);
          return;
        }
        say('Something changed. Writing the new state, encrypted with AES-GCM.');
        setRun({ ...run, stage: 3 });
      } else if (stage === 3) {
        say('Sending the result to the cloud.');
        setRun({ ...run, stage: 4 });
      } else if (world.current.offline) {
        say(`No answer. Attempt ${tries + 1} failed; waiting longer before the next one.`);
        setRun({ ...run, tries: tries + 1 });
      } else {
        say(tries ? 'Back online: delivered. Zero trust decisions can use it.' : 'Delivered. Zero trust decisions can use it.');
        setRun(IDLE);
      }
    }, wait);
    return () => clearTimeout(timer);
  }, [run]);

  const restart = (): void => {
    const resumed = run.running && run.stage >= 3;
    say(resumed ? 'Restarted. The state was already safe on disk, so delivery carries on.' : 'Restarted. State read back from disk; the schedule keeps its place.');
    setRun(resumed ? { stage: 4, tries: 0, running: true } : IDLE);
  };

  return (
    <div className="demo demo--cycle mat">
      <ol className="cycle" aria-label="One evaluation">
        {STAGES.map((name, i) => (
          <li key={name} className={run.running && i === run.stage ? 'is-now' : run.running && i < run.stage ? 'is-done' : ''}>
            {name}
          </li>
        ))}
      </ol>
      <div className="demo__controls">
        <div className="demo__row">
          <button type="button" className="button" disabled={run.running} onClick={() => (say('A check is due.'), setRun({ stage: 0, tries: 0, running: true }))}>
            Run a check
          </button>
          <button type="button" className="button button--quiet" onClick={restart}>
            Restart the agent
          </button>
        </div>
        <label className="switch">
          <input type="checkbox" checked={changed} onChange={(event) => setChanged(event.target.checked)} />
          <span>Something on the device has changed</span>
        </label>
        <label className="switch">
          <input type="checkbox" checked={offline} onChange={(event) => setOffline(event.target.checked)} />
          <span>The network is down</span>
        </label>
        <p className="demo__note">A simplified model of the ideas, not the product’s code.</p>
      </div>
      <ul className="demo__log" role="log" aria-label="What is happening">
        {log.map((line, i) => (
          <li key={`${log.length}-${i}-${line}`}>{line}</li>
        ))}
      </ul>
    </div>
  );
}
