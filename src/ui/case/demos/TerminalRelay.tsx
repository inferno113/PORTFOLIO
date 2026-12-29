import { useEffect, useRef, useState } from 'react';

/** Replies are made up: nothing here talks to a real machine. */
const REPLIES: Record<string, string[]> = {
  uptime: ['up 3 days, 4:12, load average: 0.08, 0.03, 0.01'],
  ls: ['config  logs  service'],
  whoami: ['debugger'],
  'tail -f logs': ['GET /health 200', 'GET /health 200', 'session renewed', 'GET /health 200', 'GET /health 200', 'cache warmed', 'GET /health 200'],
};

interface Frame {
  id: number;
  text: string;
  /** Typed at the engineer's end, or printed by the service. */
  typed: boolean;
}

const HOP_MS = 520;

/** Both directions of a shell session crossing the rendezvous, each on its own. */
export function TerminalRelay() {
  const [screen, setScreen] = useState<string[]>([]);
  const [frames, setFrames] = useState<Frame[]>([]);
  const [line, setLine] = useState('');
  const [sent, setSent] = useState({ typed: 0, printed: 0 });
  const next = useRef(0);
  const timers = useRef(new Set<number>());
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach((t) => clearTimeout(t));
  }, []);
  useEffect(() => {
    end.current?.parentElement?.scrollTo({ top: end.current.parentElement.scrollHeight });
  }, [screen]);

  const after = (ms: number, act: () => void): void => {
    const timer = window.setTimeout(() => {
      timers.current.delete(timer);
      act();
    }, ms);
    timers.current.add(timer);
  };
  /** Puts one message on the wire and tells the caller when it has crossed. */
  const carry = (text: string, typed: boolean, arrived: () => void): void => {
    const id = next.current++;
    setFrames((all) => [...all, { id, text, typed }]);
    setSent((n) => (typed ? { ...n, typed: n.typed + text.length } : { ...n, printed: n.printed + text.length }));
    after(HOP_MS * 2, () => {
      setFrames((all) => all.filter((f) => f.id !== id));
      arrived();
    });
  };
  const run = (command: string): void => {
    const typed = command.trim().slice(0, 40);
    if (!typed) return;
    setScreen((lines) => [...lines, `$ ${typed}`].slice(-40));
    setLine('');
    carry(typed, true, () => {
      const reply = REPLIES[typed] ?? [`${typed}: this shell only knows the commands below`];
      reply.forEach((text, i) => after(i * 640, () => carry(text, false, () => setScreen((lines) => [...lines, text].slice(-40)))));
    });
  };

  return (
    <div className="demo demo--relay mat">
      <div className="relay" aria-hidden="true">
        <span>Your terminal</span>
        <span className="relay__middle">Rendezvous</span>
        <span>Cloud service</span>
        {(['typed', 'printed'] as const).map((way) => (
          <div key={way} className={`relay__lane relay__lane--${way}`}>
            {frames.filter((f) => f.typed === (way === 'typed')).map((f) => (
              <i key={f.id}>{f.text}</i>
            ))}
          </div>
        ))}
      </div>
      <form
        className="shell"
        onSubmit={(event) => {
          event.preventDefault();
          run(line);
        }}
      >
        <div className="shell__screen" role="log" aria-label="Terminal output">
          {screen.length === 0 && <p>Connected. Try a command, then type another while it is still answering.</p>}
          {screen.map((text, i) => (
            <p key={i} className={text.startsWith('$') ? 'is-typed' : ''}>
              {text}
            </p>
          ))}
          <div ref={end} />
        </div>
        <label>
          <span aria-hidden="true">$</span>
          <span className="visually-hidden">Command</span>
          <input value={line} maxLength={40} spellCheck={false} autoComplete="off" autoCapitalize="off" onChange={(event) => setLine(event.target.value)} />
        </label>
      </form>
      <div className="demo__row">
        {Object.keys(REPLIES).map((command) => (
          <button key={command} type="button" className="chip chip--mono" onClick={() => run(command)}>
            {command}
          </button>
        ))}
      </div>
      <p className="demo__note">
        {sent.typed} characters out, {sent.printed} back. A simulation in your browser: each direction runs on its own, as the two goroutines do.
      </p>
    </div>
  );
}
