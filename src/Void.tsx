import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { creep, type Project } from './model';
import { scatter } from './layout';
import { Eyes } from './Eyes';

/** Measures an element and scatters eyes over it, optionally around a free spot in the middle. */
function useField(count: number | ((width: number) => number), hole?: { a: number; reach: number }) {
  const ref = useRef<HTMLElement>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  useLayoutEffect(() => {
    const el = ref.current!;
    // the CSS gives it exactly the space left on screen (svh, so a phone's address bar can't reshuffle the eyes)
    const measure = () => setSize(s => s?.w === el.clientWidth && s.h === el.clientHeight ? s : { w: el.clientWidth, h: el.clientHeight });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const n = size ? (typeof count === 'number' ? count : count(size.w)) : 0;
  const field = useMemo(() => size && { width: size.w, height: size.h, ...scatter(n, size.w, size.h, hole) }, [n, size, hole]);
  return { ref, field };
}

// the more scope creep, the bigger the eye; active wins a tie, and the graveyard sits mid-table so a shut eye stays readable
const rank = (p: Project) => p.status === 'abandoned' ? -75 : -(creep(p) ?? 0) - (p.status === 'active' ? 1 : 0);

export function Void({ projects }: { projects: Project[] }) {
  const { ref, field } = useField(projects.length);
  const sorted = useMemo(() => [...projects].sort((p, q) => rank(p) - rank(q)), [projects]);
  return (
    <nav ref={ref} className="void" aria-label="Unfinished projects">
      {field && sorted.map((p, n) => {
        const e = field.eyes[n], z = field.zoom, x = e.x * z, a = e.a * z, half = Math.min(p.name.length * 5 + 8, field.width / 2);
        const label = Math.min(field.width - half, Math.max(half, x)) - x + a; // keep names on screen
        return (
          <a key={p.id} href={`#/${p.id}`} style={{ left: x - a, top: (e.y - e.reach) * z, width: a * 2, height: e.reach * z * 2 }}>
            <Eyes eye={e} zoom={z} seed={n} index={creep(p)} closed={p.status === 'abandoned'} />
            <strong style={{ left: label }}>{p.name}</strong>
          </a>
        );
      })}
    </nav>
  );
}

const LAMP = { a: 80, reach: 46 };

/** 404: every eye stares at the way out. */
export function Lost({ root }: { root: string }) {
  const { ref, field } = useField(w => w < 700 ? 13 : 22, LAMP);
  return (
    <nav ref={ref} className="void" aria-label="Way back">
      {field?.eyes.map((e, n) => {
        const x = e.x * field.zoom, y = e.y * field.zoom, dx = field.width / 2 - x, dy = field.height / 2 - y, d = Math.hypot(dx, dy);
        return (
          <div key={n} className="onlooker" aria-hidden="true" style={{ left: x, top: y }}>
            <Eyes eye={e} zoom={field.zoom} seed={n} index={(n * 37) % 100} lookX={dx / d} lookY={dy / d} />
          </div>
        );
      })}
      <a className="lamp" href={root}>cd ~</a>
    </nav>
  );
}
