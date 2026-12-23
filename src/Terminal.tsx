import { useEffect, useState, type ReactNode } from 'react';

export interface Line { kind: 'cmd' | 'sys' | 'name' | 'head' | 'out' | 'bar'; text: string; href?: string }
const MS = { cmd: 45, sys: 6, name: 40, head: 14, out: 9, bar: 25 }; // per character
const PAUSE = 130; // after each line

/** The window bar and body from mofbox.dev, with a CRT screen on top. The last square goes back to the root. */
export function Terminal({ path, note, root, children }: { path: string; note?: string; root?: string; children: ReactNode }) {
  return (
    <div className="term">
      <header>
        <h1>scopecreep.sh<small> {path}</small></h1>
        {note && <span className="note">{note}</span>}
        <div className="dots">
          <i /><i />{root ? <a href={root} aria-label="Close, back to all projects" title="back to /projects"><i /></a> : <i />}
        </div>
      </header>
      <div className="screen">{children}</div>
      <div className="crt" aria-hidden="true" />
    </div>
  );
}

/** Types its lines out. Any key or click skips to the end. The full text is always there for screen readers. */
export function Typed({ lines, instant = false, onDone }: { lines: Line[]; instant?: boolean; onDone?: () => void }) {
  const [skip] = useState(() => instant || matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [ms, setMs] = useState(skip ? Infinity : 0);
  const starts: number[] = [];
  const total = lines.reduce((t, l) => { starts.push(t); return t + l.text.length * MS[l.kind] + (l.kind === 'cmd' ? 350 : PAUSE); }, 0);
  const done = ms >= total;
  useEffect(() => {
    if (done) { onDone?.(); return; }
    let frame = 0, first = -1;
    const tick = (now: number) => { if (first < 0) first = now; setMs(now - first); frame = requestAnimationFrame(tick); };
    const finish = () => setMs(Infinity);
    frame = requestAnimationFrame(tick);
    addEventListener('keydown', finish);
    addEventListener('pointerdown', finish);
    return () => { cancelAnimationFrame(frame); removeEventListener('keydown', finish); removeEventListener('pointerdown', finish); };
  }, [done]); // onDone only matters at the moment typing ends
  return (
    <div className="typed">
      {lines.map((l, i) => {
        const shown = Math.min(l.text.length, Math.max(0, Math.floor((ms - starts[i]) / MS[l.kind])));
        const here = !done && ms >= starts[i] && (i === lines.length - 1 || ms < starts[i + 1]);
        const Tag = l.kind === 'name' ? 'h2' : l.kind === 'head' ? 'h3' : 'p';
        const text = <>{l.text.slice(0, shown)}{here && <span className="cursor" aria-hidden="true" />}<span className="untyped">{l.text.slice(shown)}</span></>;
        return <Tag key={i} className={ms >= starts[i] ? l.kind : `${l.kind} waiting`}>{l.href && done ? <a href={l.href}>{text}</a> : text}</Tag>;
      })}
    </div>
  );
}

export const Prompt = () => <p className="cmd" aria-hidden="true"><span className="cursor" /></p>;
