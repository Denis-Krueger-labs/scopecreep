// Eye rendering ported from "Watching" by JIN2 (@jin_22ee), 2026. Used with permission.
// https://github.com/JIN2-ASCII/-JIN2-ASCII/tree/main/WATCHING
// Changed: TypeScript/canvas port, one eye per project, cursor gaze, scope tint, no flicker or glitch, closed eyes.
import { useLayoutEffect, useRef } from 'react';
import { CH, CW, SHAPES, type Eye } from './layout';

const POOLS = ['1il!;:', 'rtfjcvxz=+', 'aeoun0{}[]<>', '08B$#&%Q'];
const clip = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
// stable per-cell noise in [0, 1)
const noise = (x: number, y: number, s: number) => {
  const n = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453;
  return n - Math.floor(n);
};

/** Follows the cursor, unless lookX/lookY (-1 to 1) fix the gaze. `zoom` shrinks the letters too. */
export function Eyes({ eye, zoom, seed, index, closed = false, lookX, lookY = 0 }: { zoom: number; lookX?: number; lookY?: number; eye: Eye; seed: number; index: number | null; closed?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const born = useRef(-1); // survives a resize, so the eyes don't all wake up again
  // letters stay the same size in every eye, so a bigger eye simply has more of them
  const COLS = 2 * Math.ceil((eye.a + 12) / CW), ROWS = 2 * Math.ceil((eye.reach + 30) / CH), W = COLS * CW, H = ROWS * CH;
  const dpr = Math.min(window.devicePixelRatio || 1, 2) * zoom;
  useLayoutEffect(() => { // layout effect: a stale loop must never draw on a resized canvas
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const still = closed || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const sh = SHAPES[eye.shape];
    const k100 = clip((index ?? 0) / 100);
    const rgb = [240 - 38 * k100, 242 - 102 * k100, 248 + 7 * k100].map(Math.round).join(',');
    const { a, b, tilt } = eye;
    let px = lookX ?? 0, py = lookX === undefined ? 0 : lookY, gx = px, gy = py, frame = 0, last = 0;
    const follow = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      px = Math.tanh((e.clientX - r.left - r.width / 2) / 260);
      py = Math.tanh((e.clientY - r.top - r.height / 2) / 260);
    };
    const put = (c: string, lum: number, x: number, y: number) => {
      ctx.globalAlpha = lum;
      ctx.fillText(c, x + W / 2, y + H / 2);
    };
    const draw = (t: number) => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = `rgb(${rgb})`;
      ctx.font = 'bold 12px Consolas, Menlo, "DejaVu Sans Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      // eyes open one after another, then blink now and then
      const awake = t - 0.4 - (seed % 6) * 0.4;
      let o = closed ? 0 : still ? 1 : clip(awake / 0.5);
      const phase = (awake + seed * 1.3) % (4.5 + (seed % 3));
      if (!still && awake > 1 && phase < 0.2) o = Math.round(Math.abs(phase / 0.1 - 1) * 4) / 4;
      gx += (px - gx) * 0.35;
      gy += (py - gy) * 0.35;
      const jx = still ? 0 : ((Math.floor(t * 12) * 7919 + seed) % 3) - 1;
      for (let row = 0; row < ROWS; row++) {
        for (let col = 0; col < COLS; col++) {
          const X = (col + 0.5) * CW - W / 2, Y = (row + 0.5) * CH - H / 2;
          const dx = X - jx;
          const x = Math.cos(tilt) * dx + Math.sin(tilt) * Y;
          const y = -Math.sin(tilt) * dx + Math.cos(tilt) * Y - sh.shear * x;
          const u = x / a;
          const k = clip(1 - Math.abs(u) ** (u < 0 ? sh.pl : sh.pr));
          const r1 = noise(col, row, seed), r2 = noise(row, col, seed + 9);
          if (closed) { // asleep for good: a faint domed lid, a heavy curved seam, long lashes
            const seam = 0.62 * b * k ** 0.8, d = y - seam;
            if (Math.abs(u) >= 1) continue;
            if (Math.abs(d) < 8) put(POOLS[3][Math.floor(r1 * 8)], 0.9, X, Y);
            else if (d > 0 && d < 34 && r2 < 0.75 * (1 - d / 40)) put('+', 0.6, X, Y);
            else if (d < 0 && y > -0.6 * b * k ** 0.75) put(POOLS[0][Math.floor(r1 * 6)], 0.14 + 0.2 * r2, X, Y);
            continue;
          }
          if (o < 0.1) { // shut: a lid line with a few lashes
            const d = y - 0.3 * b * k ** 0.9;
            if (Math.abs(u) < 1 && Math.abs(d) < 6) put('-', 0.55, X, Y);
            else if (Math.abs(u) < 0.95 && d > 6 && d < 28 && r2 < 0.3 * (1 - (d - 6) / 22)) put('+', 0.34, X, Y);
            continue;
          }
          const n = (r1 - 0.5) * 18;
          const top = b * o * (1 - sh.hood) * k ** sh.pt;
          const bot = b * o * sh.low * k ** sh.pb;
          const inside = Math.abs(u) < 1 && y > -top + n && y < bot + n;
          if (!inside) { // lashes outside the lids
            const fd = -top + n - y > 0 ? -top + n - y : y - bot - n;
            if (Math.abs(u) < 0.98 && fd > 0 && fd < 30 && r2 < 0.5 * (1 - fd / 30)) put('+', 0.42, X, Y);
            continue;
          }
          const r = sh.rf * b;
          const ix = gx * 0.42 * a, iy = gy * 0.4 * b;
          const dist = Math.hypot(x - ix, y - iy);
          const pick = Math.floor(r1 * 12 + (still ? 0 : t * 2.2)) % 12;
          if (dist >= r) { // eyeball, darker toward the lids
            const shade = clip(Math.min(y + top - n, bot + n - y) / (0.4 * b)) ** 0.55;
            const wl = clip((0.6 + 0.45 * k ** 0.4) * (0.55 + 0.45 * shade) + (r2 - 0.5) * 0.2, 0.18, 1);
            const pool = POOLS[clip(Math.floor(wl * 4.6), 0, 3)];
            put(pool[pick % pool.length], wl, X, Y);
            continue;
          }
          const hi = [[0.16, -0.42, 0.085], [0.4, -0.4, 0.055]].some(([hx, hy, s]) => {
            const rr = Math.max((s * r) / 7, 0.9);
            return ((x - ix - hx * r) / CW) ** 2 + ((y - iy - hy * r) / CH) ** 2 < rr * rr;
          });
          if (hi) { put('8', 1, X, Y); continue; }
          // iris: black, with a rim that is brighter along the bottom
          const q = clip((dist / r - 0.6) / 0.4);
          const rim = Math.min(0.3 * q * q * (3 - 2 * q) * (1 + 1.3 * clip((y - iy) / r)), 0.7);
          if (rim >= 0.04) put(POOLS[2][pick], rim, X, Y);
        }
      }
    };
    const loop = (ms: number) => {
      if (born.current < 0) born.current = ms;
      if (ms - last > 33) { draw((ms - born.current) / 1000); last = ms; }
      frame = requestAnimationFrame(loop);
    };
    if (still) draw(0);
    else { if (lookX === undefined) window.addEventListener('pointermove', follow); frame = requestAnimationFrame(loop); }
    return () => { window.removeEventListener('pointermove', follow); cancelAnimationFrame(frame); };
  }, [eye, seed, index, closed, lookX, lookY, COLS, ROWS, W, H, dpr]);
  return <canvas ref={ref} width={W * dpr} height={H * dpr} style={{ width: W * zoom, height: H * zoom }} aria-hidden="true" />;
}
