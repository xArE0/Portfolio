import { useEffect, useRef, useState } from 'react';
import { createStage, type Stage, type View } from '../stage';
import { FACTS, type Cloth, type Fact } from './facts';
import { FLAGS_FRAG, MAX_FLAGS } from './shader';

const CLOTH: Cloth[] = ['blue', 'white', 'red', 'green', 'yellow', 'sky'];
const PRINT: NonNullable<Fact['print']>[] = ['sky', 'momo', 'ketchup', 'mango'];
const HUNG = FACTS.slice(0, MAX_FLAGS);

/** Ropes and flags, in world units. Two flags to a rope on a phone, up to five on a wide screen. */
function hang({ half, zoom, aspect }: View) {
  const across = aspect < 0.95 ? 2 : 5;
  const ropes = Math.ceil(HUNG.length / across), room = zoom * 0.68;
  const widest = Math.min(across, HUNG.length);
  const w = Math.min(half * 0.86 / widest, 0.17), h = Math.min(w * 2.75, (room / ropes) * 0.84);
  const reach = Math.min(half * 0.985, w * widest * 1.35);
  const lines = Array.from({ length: ropes }, (_, r) => {
    const top = zoom * 0.87 - r * (room / ropes);
    return { top, low: top - 0.035 };
  });
  const flags = HUNG.map((fact, i) => {
    const row = Math.floor(i / across), inRow = Math.min(across, HUNG.length - row * across);
    const x = ((i % across) - (inRow - 1) / 2) * w * 2.24, line = lines[row], t = x / reach;
    return { fact, x, y: line.low + (line.top - line.low) * t * t };
  });
  return { w, h, reach, lines, flags };
}

/** A line of prayer flags, each with a small fact on it. */
export function Flags() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const cloths = useRef<HTMLUListElement>(null);
  const [failed, setFailed] = useState(false);
  const wind = useRef(0.4);
  const gusts = useRef(new Float32Array(MAX_FLAGS));

  useEffect(() => {
    if (!canvas.current) return;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let blow = 0.4, made: Stage | null = null;
    try {
      made = createStage(canvas.current, {
        frag: FLAGS_FRAG,
        still: calm,
        zoom: aspect => (aspect < 0.75 ? 1.22 : aspect < 1.1 ? 1.1 : 1),
        move: (dt, view) => {
          blow += (wind.current + 0.25 * Math.sin(view.clock * 0.5) - blow) * Math.min(1, dt * 1.6);
          gusts.current.forEach((g, i, all) => { all[i] = Math.max(0, g - dt * 0.7); });
          return false;
        },
        set: (gl, u, view) => {
          const { w, h, reach, lines, flags } = hang(view);
          const flag = new Float32Array(MAX_FLAGS * 4), rope = new Float32Array(16);
          flags.forEach((f, i) => flag.set([f.x, f.y, CLOTH.indexOf(f.fact.cloth), f.fact.print ? PRINT.indexOf(f.fact.print) + 1 : 0], i * 4));
          lines.slice(0, 4).forEach((l, i) => rope.set([l.top, l.low, reach, 1], i * 4));
          gl.uniform4fv(u.uFlag, flag);
          gl.uniform4fv(u.uRope, rope);
          gl.uniform1fv(u.uGust, gusts.current);
          gl.uniform1i(u.uFlags, flags.length);
          gl.uniform2f(u.uSize, w, h);
          gl.uniform1f(u.uBlow, calm ? 0.2 : blow);
          gl.uniform1f(u.uStep, 5.85);
          gl.uniform1f(u.uHz, view.zoom * 0.3);
          gl.uniform2f(u.uHead, 0, 0.12);
        },
        walker: () => ({ x: 0, y: 0.125, size: 0.03, shown: 1 }),
        dawn: () => 0.9,
        after: view => {
          const { w, h, flags } = hang(view), px = view.height / view.zoom;
          flags.forEach((f, i) => {
            const item = cloths.current?.children[i] as HTMLElement | undefined;
            if (!item) return;
            item.style.translate = `${(view.width / 2 + (f.x - w) * px).toFixed(1)}px ${(view.height - f.y * px).toFixed(1)}px`;
            item.style.width = `${(w * 2 * px).toFixed(1)}px`;
            item.style.height = `${(h * px).toFixed(1)}px`;
          });
        },
      });
    } catch (error) {
      console.error(error);
    }
    if (!made) queueMicrotask(() => setFailed(true));
    return () => made?.destroy();
  }, []);

  return (
    <div
      className={failed ? 'cloths is-plain' : 'cloths'}
      onPointerMove={e => { wind.current = (e.clientX / window.innerWidth - 0.5) * 2.2; }}
    >
      {!failed && <canvas ref={canvas} aria-hidden="true" />}
      <ul ref={cloths}>
        {HUNG.map((f, i) => (
          <li key={f.label} onPointerDown={() => { gusts.current[i] = 1; }} onPointerEnter={() => { gusts.current[i] = Math.max(gusts.current[i], 0.6); }}>
            <p data-flag={f.cloth}><span>{f.label}</span><b>{f.text}</b></p>
          </li>
        ))}
      </ul>
    </div>
  );
}
