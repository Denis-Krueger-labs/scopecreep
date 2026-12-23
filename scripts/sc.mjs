#!/usr/bin/env node
// Edits project files. Usage: npm run sc -- help
import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const root = process.env.SC_ROOT ?? join(import.meta.dirname, '..');
const DIRS = ['projects', 'private'].map(d => join(root, d));
const STATUS = { active: 'WIP', maintenance: 'Maintenance', backlog: 'Backlog', completed: 'Completed', abandoned: 'Abandoned', unsorted: 'Undecided' };
const FIELDS = ['name', 'description', 'currentObjective', 'originalObjective'];
const HELP = `new <id> "<name>" "<description>" [--private]   (What if...)
baseline <id> "<objective>" "<item>" ...         write the original scope, once
creep <id> "<title>" "<reason>"                  (Just a tiny feature)
park <id> "<idea>"                               add to the project's backlog
promote <id> <number> "<reason>"                 move a backlog idea into scope
status <id> ${Object.keys(STATUS).join('|')}
set <id> ${FIELDS.join('|')} "<value>"
show <id>
list
check`;

const die = m => { console.error(m); process.exit(1); };
const all = () => DIRS.filter(existsSync).flatMap(d => readdirSync(d).filter(f => f.endsWith('.json')).map(f => join(d, f)));
const read = f => { try { return JSON.parse(readFileSync(f, 'utf8')); } catch (e) { return die(`${f}: ${e.message}`); } };
const write = (f, p) => writeFileSync(f, JSON.stringify(p, null, 2) + '\n');
const find = id => all().find(f => f.endsWith(`/${id}.json`) || f.endsWith(`\\${id}.json`)) ?? die(`No project "${id}". Try: list`);
const need = (...v) => v.every(x => x?.trim()) || die(HELP);
const today = () => new Date().toLocaleDateString('sv-SE');

const [cmd = 'help', ...rest] = process.argv.slice(2);
const isPrivate = rest.includes('--private');
const [id, a, b] = rest.filter(x => x !== '--private');
const edit = change => { need(id); const f = find(id), p = read(f); change(p); write(f, p); console.log(`saved ${f}`); };
const addEvent = (p, title, reason) => p.events.push({ date: today(), type: 'feature', title, reason });

switch (cmd) {
  case 'new': {
    need(id, a, b);
    if (!/^[a-z0-9-]+$/.test(id)) die('id: lowercase letters, digits and dashes only');
    if (all().some(f => read(f).id === id)) die(`"${id}" already exists`);
    const dir = DIRS[isPrivate ? 1 : 0];
    mkdirSync(dir, { recursive: true });
    write(join(dir, `${id}.json`), { id, name: a, description: b, status: 'backlog', statusLabel: STATUS.backlog, originalObjective: 'Not written down yet.', currentObjective: 'Not written down yet.', historyTracked: false, initialScope: [], events: [], backlog: [], parts: [] });
    console.log(`created ${id}${isPrivate ? ' (private)' : ''}`);
    break;
  }
  case 'baseline': {
    const items = rest.slice(2).filter(x => x !== '--private');
    need(id, a, ...items);
    if (!items.length) die(HELP);
    edit(p => {
      if (p.historyTracked) die('Original scope is already written. Use creep.');
      Object.assign(p, { historyTracked: true, originalObjective: a, currentObjective: a, initialScope: items });
    });
    break;
  }
  case 'creep': need(a, b); edit(p => addEvent(p, a, b)); break;
  case 'park': need(a); edit(p => (p.backlog ??= []).push(a)); break;
  case 'promote': need(a, b); edit(p => {
    const i = Number(a) - 1;
    if (!p.backlog?.[i]) die(`No backlog item ${a}`);
    addEvent(p, p.backlog.splice(i, 1)[0], b);
  }); break;
  case 'status': if (!Object.hasOwn(STATUS, a ?? '')) die(HELP); edit(p => Object.assign(p, { status: a, statusLabel: STATUS[a] })); break;
  case 'set': if (!FIELDS.includes(a)) die(HELP); need(b); edit(p => { p[a] = b; }); break;
  case 'show': need(id); console.log(readFileSync(find(id), 'utf8')); break;
  case 'list': for (const f of all()) { const p = read(f); console.log(`${p.id.padEnd(36)} ${p.status}`); } break;
  case 'check': {
    const seen = new Set(), bad = [];
    for (const f of all()) {
      const p = read(f);
      if (!p.id || !f.endsWith(`${p.id}.json`)) bad.push(`${f}: id must match the file name`);
      if (seen.has(p.id)) bad.push(`${f}: duplicate id`);
      seen.add(p.id);
      if (!Object.hasOwn(STATUS, p.status)) bad.push(`${f}: unknown status`);
      if (p.estimate != null && !(p.estimate >= 0 && p.estimate <= 10)) bad.push(`${f}: estimate must be 0 to 10 or null`);
      for (const k of ['initialScope', 'events']) if (!Array.isArray(p[k])) bad.push(`${f}: ${k} must be a list`);
    }
    if (bad.length) die(bad.join('\n'));
    console.log(`${seen.size} projects OK`);
    break;
  }
  default: console.log(HELP);
}
