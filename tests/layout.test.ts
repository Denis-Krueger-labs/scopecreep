import { expect, it } from 'vitest';
import { clash, scatter } from '../src/layout';

it.each([[1425, 800], [885, 900], [375, 740], [2560, 1300], [320, 500], [360, 430], [820, 210]])('scatters 31 eyes at %ix%i', (w, h) => {
  const { zoom, eyes } = scatter(31, w, h);
  expect(zoom).toBeGreaterThan(0.45); // still readable
  expect(eyes).toHaveLength(31);
  eyes.forEach((e, i) => {
    expect(e.x - e.a).toBeGreaterThan(0);
    expect(e.x + e.a).toBeLessThan(w / zoom);
    expect(e.y + e.reach).toBeLessThan(h / zoom);
    expect(eyes.slice(i + 1).some(o => clash(e, o))).toBe(false);
  });
  expect(Math.max(...eyes.map(e => e.a)) / Math.min(...eyes.map(e => e.a))).toBeGreaterThan(2);
  expect(scatter(31, w, h).eyes).toEqual(eyes);
});
it.each([[1390, 560, 22], [340, 500, 13], [500, 280, 13]])('keeps the middle free at %ix%i', (w, h, n) => {
  const { zoom, eyes } = scatter(n, w, h, { a: 80, reach: 46 });
  expect(eyes).toHaveLength(n);
  for (const e of eyes) expect(((e.x * zoom - w / 2) / (e.a * zoom + 80)) ** 2 + ((e.y * zoom - h / 2) / (e.reach * zoom + 46)) ** 2).toBeGreaterThan(1);
});
