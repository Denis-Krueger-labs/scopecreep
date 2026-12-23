import { useEffect, useState } from 'react';
const data = Object.values(import.meta.glob('../projects/*.json', { eager: true, import: 'default' }));
import { creep, scopeIndex, type Project } from './model';
import { Prompt, Terminal, Typed, type Line } from './Terminal';
import { Lost, Void } from './Void';

// this page is about scope creep, so finished projects are not on it
const projects = (data as Project[]).filter(p => p.status !== 'completed');

const BOOT: Line[] = [{ kind: 'cmd', text: './scopecreep.sh --watch /projects' }];

function report(p: Project): Line[] {
  const c = creep(p), index = scopeIndex(p);
  const out: Line[] = [
    { kind: 'cmd', text: `./scopecreep.sh ${p.id}` },
    { kind: 'sys', text: `Scope report for ${p.id}` },
    { kind: 'name', text: p.name },
    { kind: 'out', text: p.description },
    { kind: 'sys', text: `status: ${p.statusLabel ?? p.status}` },
    c === null
      ? { kind: 'sys', text: 'scope creep: not scored, nobody wrote down where it started' }
      : { kind: 'bar', text: `scope creep [${'#'.repeat(Math.min(10, Math.round(c / 10))).padEnd(10, '-')}] ${p.estimate != null ? `${p.estimate}/10` : `${c}%`}` },
  ];
  const add = (title: string, ...text: string[]) => { if (text.length) out.push({ kind: 'head', text: title }, ...text.map(t => ({ kind: 'out' as const, text: t }))); };
  add('Original objective', p.originalObjective);
  add('Current objective', p.currentObjective);
  add('Initial scope', ...(p.scopeNote ? [p.scopeNote] : []), ...p.initialScope.map(s => `- ${s}`));
  add('Just a tiny feature', ...(p.growth ? [p.growth] : []), ...p.events.map(e => `+ ${e.date} ${e.title}: ${e.reason}`));
  if (index !== null) out.push({ kind: 'sys', text: `measured since tracking began: +${index}%` });
  add('Parts', ...(p.parts ?? []).map(x => `- ${x}`));
  add('Backlog', ...(p.backlog ?? []).map(x => `- ${x}`));
  if (p.link) out.push({ kind: 'head', text: 'Source' }, { kind: 'out', text: p.link, href: p.link });
  return out;
}

// real paths such as /foo get here through 404.html, see the README
const atRoot = /^\/(index\.html)?$/.test(location.pathname);
const ROOT = atRoot ? '#/' : '/';
const lost = (where: string): Line[] => [
  { kind: 'cmd', text: `cd ${where.length > 40 ? `${where.slice(0, 40)}...` : where}` },
  { kind: 'sys', text: '404: no such project, or it finally got finished' },
  { kind: 'name', text: 'Seems like you got lost' },
  { kind: 'out', text: 'Let the eyes guide you back, little moth.' },
];

let booted = false; // the intro types itself once per visit, not on every way back

export default function App() {
  const [hash, setHash] = useState(location.hash);
  const [ready, setReady] = useState(booted);
  useEffect(() => {
    const onChange = () => { setHash(location.hash); scrollTo(0, 0); };
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  const where = atRoot ? hash.replace(/^#/, '') : location.pathname;
  const open = atRoot && projects.find(p => hash === `#/${p.id}`);
  return (
    <main className={open ? undefined : 'home'}>
      {!open && where !== '' && where !== '/' ? (
        <Terminal path="/dev/null" note="lost" root={ROOT}>
          <Typed key={where} lines={lost(where)} />
          <Lost root={ROOT} />
        </Terminal>
      ) : open ? (
        <Terminal path={`/projects/${open.id}`} root={ROOT}>
          <Typed key={open.id} lines={report(open)} />
          <Prompt />
        </Terminal>
      ) : (
        <Terminal path="/projects" note={`${projects.length} watching`}>
          <Typed lines={BOOT} instant={booted} onDone={() => { booted = true; setReady(true); }} />
          {ready ? <><Void projects={projects} /><Prompt /></> : <div className="void-space" />}
        </Terminal>
      )}
      <footer>Eyes adapted from <a href="https://github.com/JIN2-ASCII/-JIN2-ASCII/tree/main/WATCHING">Watching by JIN2 (@jin_22ee)</a>, used with permission.</footer>
    </main>
  );
}
