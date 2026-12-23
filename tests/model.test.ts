import { expect, it } from 'vitest';
import { creep, scopeIndex, type Project } from '../src/model';

const data = Object.values(import.meta.glob<Project>('../projects/*.json', { eager: true, import: 'default' }));
const base: Project = { id: 'x', name: 'x', status: 'active', description: '', originalObjective: '', currentObjective: '', historyTracked: true, initialScope: ['a', 'b'], events: [] };

it('computes added over initial', () => {
  expect(scopeIndex(base)).toBe(0);
  expect(scopeIndex({ ...base, events: [{ date: '2026-12-23', type: 'feature', title: 't', reason: 'r' }] })).toBe(50);
});
it('reports unknown history as null', () => {
  expect(scopeIndex({ ...base, historyTracked: false })).toBeNull();
  expect(scopeIndex({ ...base, initialScope: [] })).toBeNull();
});
it('prefers the estimate over the measured index', () => {
  expect(creep({ ...base, estimate: 9 })).toBe(90);
  expect(creep({ ...base, estimate: 0 })).toBe(0);
  expect(creep({ ...base, estimate: null, historyTracked: false })).toBeNull();
});
it('has unique project ids', () => {
  expect(new Set(data.map(p => p.id)).size).toBe(data.length);
});
