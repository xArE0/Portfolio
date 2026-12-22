import { useEffect, useRef, useState } from 'react';
import { createStage, type Stage } from '../stage';
import { GROUPS, placeStars, type Star } from './layout';
import { MAX_STARS, STARS_FRAG } from './shader';

const SKILLS = placeStars(1, 1, true);

/** The skills on the site, as constellations. */
export function Stars() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const sky = useRef<HTMLUListElement>(null);
  const names = useRef<HTMLDivElement>(null);
  const stage = useRef<Stage | null>(null);
  const chosen = useRef(-1);
  const [hot, setHot] = useState(-1);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    chosen.current = hot;
    stage.current?.redraw();
  }, [hot]);

  useEffect(() => {
    if (!canvas.current) return;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let stars: Star[] = [], laid = '';
    let drawn = calm ? 99 : 0;
    const glow = new Float32Array(SKILLS.length);
    let made: Stage | null = null;
    try {
      made = createStage(canvas.current, {
        frag: STARS_FRAG,
        still: calm,
        zoom: aspect => (aspect < 0.75 ? 1.22 : aspect < 1.1 ? 1.1 : 1),
        move: dt => {
          drawn += dt * 6;
          glow.forEach((g, i) => {
            glow[i] += ((chosen.current === i ? 1 : 0) - g) * (dt ? Math.min(1, dt * 10) : 1);
          });
          return false;
        },
        set: (gl, u, view) => {
          const key = `${view.half} ${view.zoom}`;
          if (key !== laid) {
            laid = key;
            stars = placeStars(view.half, view.zoom, view.aspect < 0.95).slice(0, MAX_STARS);
          }
          const at = new Float32Array(MAX_STARS * 4), links = new Float32Array(MAX_STARS * 4), lit = new Float32Array(MAX_STARS * 2);
          const warm = GROUPS.map((_, g) => Math.max(0, ...stars.map((s, i) => (s.group === g ? glow[i] : 0))));
          let count = 0;
          stars.forEach((s, i) => {
            at.set([s.x, s.y, s.group, glow[i]], i * 4);
            const next = stars[i + 1];
            if (next?.group !== s.group) return;
            links.set([s.x, s.y, next.x, next.y], count * 4);
            lit.set([Math.max(0, Math.min(1, drawn - i)), (s.group % 5) + 10 * Math.round(warm[s.group] * 10)], count * 2);
            count++;
          });
          gl.uniform4fv(u.uStar, at);
          gl.uniform4fv(u.uLink, links);
          gl.uniform2fv(u.uDrawn, lit);
          gl.uniform1i(u.uStars, stars.length);
          gl.uniform1i(u.uLinks, count);
          gl.uniform1f(u.uStep, 4.93);
          gl.uniform1f(u.uSpread, 3); // keeps the moon out of the way
          gl.uniform1f(u.uHz, view.zoom * (view.aspect < 0.95 ? 0.15 : 0.17));
          gl.uniform2f(u.uHead, -view.half * 0.3, 0.115);
          // a shooting star every so often
          const t = (view.clock * 0.8) % 11, n = Math.floor((view.clock * 0.8) / 11);
          const m = new Float32Array(16).fill(-1);
          if (!calm && t < 0.9) m.set([(n * 0.37 + 0.15) % 0.8, 0.95 - ((n * 0.23) % 0.3), t, 0.24]);
          gl.uniform4fv(u.uMeteor, m);
        },
        walker: view => ({ x: -view.half * 0.3, y: 0.115, size: 0.028, shown: 1 }),
        after: view => {
          const px = view.height / view.zoom;
          stars.forEach((s, i) => {
            const item = sky.current?.children[i] as HTMLElement | undefined;
            item?.style.setProperty('translate', `${(view.width / 2 + s.x * px).toFixed(1)}px ${(view.height - s.y * px).toFixed(1)}px`);
          });
          GROUPS.forEach((_, g) => {
            const own = stars.filter(s => s.group === g), name = names.current?.children[g] as HTMLElement | undefined;
            const top = Math.max(...own.map(s => s.y)), x = own.reduce((sum, s) => sum + s.x, 0) / own.length;
            name?.style.setProperty('translate', `${(view.width / 2 + x * px).toFixed(1)}px ${(view.height - top * px).toFixed(1)}px`);
          });
        },
      });
    } catch (error) {
      console.error(error);
    }
    stage.current = made;
    if (!made) queueMicrotask(() => setFailed(true));
    return () => {
      made?.destroy();
      stage.current = null;
    };
  }, []);

  const star = SKILLS[hot];
  return (
    <div className={failed ? 'stars is-plain' : 'stars'}>
      {!failed && <canvas ref={canvas} aria-hidden="true" />}
      <div ref={names} className="stars-names" aria-hidden="true">
        {GROUPS.map((g, i) => <p key={g} data-group={i % 5}>{g}</p>)}
      </div>
      <ul ref={sky} className="stars-sky" aria-label="Skills">
        {SKILLS.map((s, i) => (
          <li key={s.name}>
            <button
              type="button"
              aria-pressed={i === hot}
              onClick={() => setHot(i)}
              onPointerEnter={e => e.pointerType === 'mouse' && setHot(i)}
              onFocus={() => setHot(i)}
            >
              <span>{s.name}</span>
            </button>
          </li>
        ))}
      </ul>
      <p className="stars-note" role="status">
        {star ? (
          <><b>{star.name}</b> {star.usedIn.length ? <>in {star.usedIn.join(', ')}</> : <>· {GROUPS[star.group]}</>}</>
        ) : 'Pick a star to see where I used it.'}
      </p>
    </div>
  );
}
