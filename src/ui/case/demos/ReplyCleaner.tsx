import { useState } from 'react';

const SAMPLES: [string, string][] = [
  ['Two options', '**Option 1 (concise)**\nBackend engineer who builds reliable services in Go and Node.js.\n\n**Option 2 (detailed)**\nSeasoned backend engineer with a passion for reliable services.'],
  ['In a code fence', '```text\nBackend engineer who builds reliable services in Go and Node.js.\n```'],
  ['With a label', 'Enhanced professional summary: Backend engineer who builds reliable services in Go and Node.js.'],
  ['Already clean', 'Backend engineer who builds reliable services in Go and Node.js.'],
];

/** The passes, in order, exactly as the server applies them (server/controllers/aiController.js). */
const PASSES: [string, (text: string) => string][] = [
  ['Strip code fences', (t) => t.replace(/^```(?:text|markdown)?\s*/i, '').replace(/\s*```$/i, '').trim()],
  [
    'Keep only the first option',
    (t) => {
      const first = t.match(/(?:^|\n)\s*(?:\*\*)?Option\s*1\b[^\n]*\n([\s\S]*?)(?:\n\s*(?:\*\*)?Option\s*2\b|$)/i);
      return first?.[1] ? first[1].trim() : t;
    },
  ],
  [
    'Drop headings and labels',
    (t) =>
      t
        .replace(/^\s*(?:enhanced\s+summary|enhanced\s+professional\s+summary|enhanced\s+job\s+description)\s*[:-]\s*/i, '')
        .replace(/^\s*(?:summary|professional\s+summary|job\s+description)\s*[:-]\s*/i, '')
        .replace(/^\s*(?:\*\*)?option\s*\d+\s*(?:\*\*)?\s*[:-]?\s*/i, '')
        .trim(),
  ],
  ['Close up blank lines', (t) => t.replace(/\n{3,}/g, '\n\n').trim()],
];

/** Language models do not always do as they are told. This runs the product's own clean-up on whatever they reply. */
export function ReplyCleaner() {
  const [reply, setReply] = useState(SAMPLES[0][1]);
  let text = reply.trim();
  const passes = PASSES.map(([name, clean]) => {
    const after = clean(text);
    const changed = after !== text;
    text = after;
    return { name, changed };
  });

  return (
    <div className="demo demo--cleaner mat">
      <div className="demo__controls">
        <div className="demo__row" role="group" aria-label="A sample reply">
          {SAMPLES.map(([name, sample]) => (
            <button key={name} type="button" className="chip" aria-pressed={reply === sample} onClick={() => setReply(sample)}>
              {name}
            </button>
          ))}
        </div>
        <label>
          <span>What the model sent back. Edit it, and try to break it.</span>
          <textarea value={reply} rows={7} maxLength={900} spellCheck={false} onChange={(event) => setReply(event.target.value)} />
        </label>
      </div>
      <ol className="passes" aria-label="Clean-up passes">
        {passes.map(({ name, changed }) => (
          <li key={name} className={changed ? 'is-used' : ''}>
            {name}
            <span>{changed ? 'cleaned something' : 'nothing to do'}</span>
          </li>
        ))}
      </ol>
      <div className="demo__result">
        <p className="kicker">What the user sees</p>
        <p className="demo__answer" role="status">
          {text || 'Nothing usable was left, so the user gets an error and keeps their own words.'}
        </p>
      </div>
    </div>
  );
}
