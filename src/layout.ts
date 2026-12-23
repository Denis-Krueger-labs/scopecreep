// Scatters eyes of very different sizes without a grid, biggest first.
export const CW = 8, CH = 12;
export const SHAPES = [
  { pl: 2.0, pr: 2.0, pt: 0.75, pb: 0.85, low: 0.75, hood: 0, shear: 0, rf: 0.78 },
  { pl: 1.6, pr: 1.6, pt: 0.55, pb: 0.55, low: 0.95, hood: 0, shear: 0, rf: 0.84 },
  { pl: 2.6, pr: 1.7, pt: 0.85, pb: 0.9, low: 0.6, hood: 0.22, shear: 0.1, rf: 0.74 },
  { pl: 1.8, pr: 3.0, pt: 0.7, pb: 0.9, low: 0.55, hood: 0.1, shear: -0.12, rf: 0.76 },
  { pl: 3.0, pr: 3.0, pt: 1.0, pb: 1.1, low: 0.5, hood: 0, shear: 0, rf: 0.7 },
  { pl: 1.7, pr: 2.3, pt: 0.6, pb: 0.7, low: 0.9, hood: 0, shear: 0.06, rf: 0.8 },
  { pl: 2.2, pr: 1.5, pt: 0.9, pb: 0.6, low: 0.8, hood: 0.28, shear: -0.05, rf: 0.77 },
  { pl: 1.3, pr: 1.3, pt: 0.45, pb: 0.45, low: 1.0, hood: 0, shear: 0, rf: 0.88 },
  { pl: 3.2, pr: 3.2, pt: 1.1, pb: 1.1, low: 0.6, hood: 0, shear: 0, rf: 0.8 },
  { pl: 1.5, pr: 3.4, pt: 0.5, pb: 1.0, low: 0.45, hood: 0.35, shear: 0.18, rf: 0.72 },
  { pl: 3.4, pr: 1.4, pt: 1.2, pb: 0.5, low: 0.95, hood: 0, shear: -0.2, rf: 0.8 },
];
/** Centre x/y, half width a, half height b, and the half height `reach` it covers once tilted. */
export interface Eye { x: number; y: number; a: number; b: number; reach: number; shape: number; tilt: number }

const MIN_A = 36, GAP = 13;
const random = (s: number) => () => {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
export const clash = (p: Eye, q: Eye) =>
  ((p.x - q.x) / (p.a + q.a + GAP)) ** 2 + ((p.y - q.y) / (p.reach + q.reach + GAP)) ** 2 < 1;
const resize = (e: Eye, a: number): Eye => {
  const b = (e.b / e.a) * a;
  return { ...e, a, b, reach: 1.06 * Math.hypot(b, a * (e.tilt + SHAPES[e.shape].shear)) };
};

/**
 * Eye 0 is the biggest. The same input always gives the same layout. `hole` keeps the middle free.
 * The space is fixed: if the eyes don't fit, everything is zoomed out until they do.
 * Eyes are placed in a space of screenWidth/zoom by screenHeight/zoom, so multiply by zoom to draw them.
 */
export function scatter(count: number, screenWidth: number, screenHeight: number, hole?: { a: number; reach: number }): { zoom: number; eyes: Eye[] } {
  for (let zoom = 1; ; zoom *= 0.95) {
    const width = Math.max(screenWidth, 200) / zoom, height = Math.max(screenHeight, 80) / zoom;
    const base = Math.min(270, Math.max(105, width * 0.17), Math.max(80, 1.3 * Math.sqrt(width * height / count)));
    const centre = hole && { x: width / 2, y: height / 2, a: hole.a / zoom, b: hole.reach / zoom, reach: hole.reach / zoom, shape: 0, tilt: 0 };
    const fits = (e: Eye) => e.x - e.a > GAP && e.x + e.a < width - GAP && e.y - e.reach > 20 && e.y + e.reach < height - 20 && !(centre && clash(e, centre));
    for (let scale = 1; scale > 0.72; scale -= 0.07) {
      const rnd = random(11), eyes: Eye[] = [];
      for (let n = 0; n < count; n++) {
        const shape = (n * 7 + 1) % SHAPES.length, tilt = (n % 2 ? 1 : -1) * (0.04 + rnd() * 0.24) - SHAPES[shape].shear * 0.6;
        const size = base * scale * (0.2 + 0.8 * 0.87 ** n) * (n ? 0.8 + rnd() * 0.3 : 1);
        const seed = resize({ x: 0, y: 0, a: 1, b: 0.5 + rnd() * 0.32, reach: 0, shape, tilt }, Math.max(MIN_A, size));
        let spot: Eye | undefined, room = 0, found = 0;
        for (let i = 0; i < 1500 && found < 6; i++) {
          const e = { ...seed, x: rnd() * width, y: rnd() * height };
          // the biggest eye stays near the middle, but never exactly on it
          if (!n && !hole && (Math.abs(e.x / width - 0.43) > 0.06 || Math.abs(e.y / height - 0.52) > 0.08)) continue;
          if (!fits(e) || eyes.some(o => clash(e, o))) continue;
          // of a few free spots take the emptiest, so no big holes are left
          const free = Math.min(...eyes.map(o => Math.hypot(e.x - o.x, e.y - o.y) - (o.a + o.reach) / 2), Infinity);
          if (!found++ || free > room) { spot = e; room = free; }
        }
        if (!spot) break;
        eyes.push(spot);
      }
      if (eyes.length < count) continue;
      // let every eye swell into the space left around it
      const limit = eyes.map(e => e.a * 1.6);
      for (let round = 0; round < 14; round++) eyes.forEach((e, i) => {
        const big = resize(e, e.a * 1.035);
        if (big.a <= limit[i] && fits(big) && !eyes.some((o, j) => j !== i && clash(big, o))) eyes[i] = big;
      });
      return { zoom, eyes };
    }
  }
}
