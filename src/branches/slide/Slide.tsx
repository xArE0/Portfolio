import { useCallback, useEffect, useRef, useState } from 'react';
import type { ScreenProps } from '..';
import { createStage, type Stage, type View } from '../stage';
import { HUT, LAMP, LENGTH, newRun, PINE, placeAt, ROCK, slide, YAK, type Run, type Steer } from './game';
import { EYE, MAX_THINGS, NEAR, SLIDE_FRAG } from './shader';

const BEST = 'climb:slide-best';
const HORIZON = 0.63;
const HIT: Record<number, string> = { [PINE]: 'a pine', [ROCK]: 'a rock', [YAK]: 'a yak', [HUT]: 'a house' };

const readBest = () => {
  try {
    return Number(localStorage.getItem(BEST)) || 0;
  } catch {
    return 0;
  }
};

interface Shown {
  state: Run['state'];
  metres: number;
  lamps: number;
  hearts: number;
  place: string;
  hit: number;
}
const show = (run: Run): Shown => ({
  state: run.state, metres: Math.min(LENGTH, Math.floor(run.z)), lamps: run.lamps, hearts: run.hearts, place: placeAt(run), hit: run.hit,
});

/** Slide down the mountain just climbed, back through the night. */
export function Slide({ onClose }: ScreenProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<Stage | null>(null);
  const [first] = useState(newRun);
  const run = useRef(first);
  const finger = useRef<number | null>(null);
  const keys = useRef(new Set<string>());
  const main = useRef<HTMLButtonElement>(null);
  const [shown, setShown] = useState(() => show(first));
  const [best, setBest] = useState(readBest);
  const [fresh, setFresh] = useState(false);
  const [failed, setFailed] = useState(false);

  const start = useCallback(() => {
    run.current = newRun();
    run.current.state = 'sliding';
    finger.current = null;
    keys.current.clear();
    setFresh(false);
    setShown(show(run.current));
    stage.current?.setStill(false);
  }, []);

  useEffect(() => {
    if (!canvas.current) return;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let camera = 0, bend = 0, tilt = 0, spray = 0, hurt = 0, before = '';
    const follow = (view: View) => (view.aspect < 0.95 ? 0.3 : 0.55);

    const move = (dt: number, view: View) => {
      const r = run.current;
      const held = keys.current;
      const turn = (held.has('right') ? 1 : 0) - (held.has('left') ? 1 : 0);
      const steer: Steer = finger.current !== null && !turn ? { to: finger.current } : { turn };
      const touched = slide(r, dt, steer);
      if (touched && touched !== LAMP && !calm) hurt = 1;
      const ease = (rate: number) => (dt ? Math.min(1, dt * rate) : 1);
      camera += (r.x * follow(view) - camera) * ease(9);
      tilt += (-r.vx * 0.22 - tilt) * ease(12);
      spray += (r.vx * 0.42 - spray) * ease(10);
      hurt = Math.max(0, hurt - dt * 2.2);
      bend = calm ? 0 : 0.0019 * Math.sin(r.z * 0.021) + 0.0008 * Math.sin(r.z * 0.05 + 1);
      const now = show(r);
      const key = Object.values(now).join();
      if (key !== before) {
        before = key;
        setShown(now);
        if ((r.state === 'over' || r.state === 'home') && now.metres > readBest()) {
          try {
            localStorage.setItem(BEST, String(now.metres));
          } catch {
            // private windows may refuse; the score just isn't kept
          }
          setBest(now.metres);
          setFresh(true);
        }
      }
      if (calm && r.state !== 'sliding') queueMicrotask(() => stage.current?.setStill(true));
      return r.state === 'sliding';
    };

    let made: Stage | null = null;
    try {
      made = createStage(canvas.current, {
        frag: SLIDE_FRAG,
        still: calm,
        zoom: aspect => (aspect < 0.75 ? 1.1 : 1),
        move,
        set: (gl, u, view) => {
          const r = run.current;
          const top = HORIZON * view.zoom, head = (r.x - camera) / NEAR;
          const eye = r.z - NEAR;
          const ahead = r.things.filter(t => !t.gone && t.z - eye > 1.5 && t.z - eye < 62).slice(0, MAX_THINGS);
          const data = new Float32Array(MAX_THINGS * 4);
          ahead.forEach((t, i) => data.set([t.x, t.z - eye, t.kind, t.seed], i * 4));
          gl.uniform4fv(u.uThing, data);
          gl.uniform1i(u.uThings, ahead.length);
          gl.uniform1f(u.uStep, 6 - 3.6 * Math.min(1, r.z / LENGTH));
          gl.uniform1f(u.uDown, eye);
          gl.uniform1f(u.uAcross, camera);
          gl.uniform1f(u.uBend, bend);
          gl.uniform1f(u.uHz, top);
          gl.uniform1f(u.uTilt, tilt);
          gl.uniform1f(u.uSpray, spray);
          gl.uniform1f(u.uHurt, hurt);
          gl.uniform2f(u.uCam, camera * 0.1, 0);
          gl.uniform2f(u.uHead, head, top - EYE / NEAR + 0.05);
        },
        walker: view => {
          const r = run.current;
          const blink = r.safe > 0 && r.state === 'sliding' && Math.floor(view.clock * 9) % 2 ? 0.25 : 1;
          return { x: (r.x - camera) / NEAR, y: HORIZON * view.zoom - EYE / NEAR + 0.055, size: 0.044, shown: blink };
        },
        dawn: () => Math.max(0, 1 - run.current.z / (LENGTH * 0.2)),
      });
    } catch (error) {
      console.error(error);
    }
    stage.current = made;
    if (!made) queueMicrotask(() => setFailed(true));
    if (import.meta.env.DEV) Object.assign(window, { slideRun: run, slideStage: made });
    return () => {
      made?.destroy();
      stage.current = null;
    };
  }, []);

  useEffect(() => {
    const names: Record<string, string> = { ArrowLeft: 'left', a: 'left', A: 'left', ArrowRight: 'right', d: 'right', D: 'right' };
    const held = keys.current;
    const onKey = (e: KeyboardEvent) => {
      const name = names[e.key];
      if (!name) return;
      e.preventDefault();
      if (e.type === 'keydown') {
        finger.current = null;
        held.add(name);
      } else held.delete(name);
    };
    const letGo = () => held.clear();
    window.addEventListener('keydown', onKey);
    window.addEventListener('keyup', onKey);
    window.addEventListener('blur', letGo);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('keyup', onKey);
      window.removeEventListener('blur', letGo);
    };
  }, []);

  const waiting = shown.state !== 'sliding';
  useEffect(() => {
    if (waiting) main.current?.focus({ preventScroll: true });
  }, [waiting]);

  // the @ goes where the finger is; a phone's width is the whole slope
  const point = (e: React.PointerEvent) => {
    if (e.type === 'pointermove' && e.pointerType !== 'mouse' && finger.current === null) return;
    const span = Math.min(window.innerWidth, window.innerHeight * 0.8) * 0.42;
    finger.current = Math.max(-1.1, Math.min(1.1, (e.clientX - window.innerWidth / 2) / span));
  };
  const lift = (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse') finger.current = null;
  };

  if (failed) return <p className="screen-note">This game needs WebGL 2, which this browser doesn’t offer.</p>;
  return (
    <div className="slide" onPointerDown={point} onPointerMove={point} onPointerUp={lift} onPointerCancel={lift}>
      <canvas ref={canvas} aria-hidden="true" />
      <p className="slide-score">
        <span><b>{shown.metres}</b> m</span>
        <span aria-label={`${shown.lamps} lamps`}><i aria-hidden="true">●</i> {shown.lamps}</span>
        <span aria-label={`${shown.hearts} hearts left`} className="slide-hearts">
          <span aria-hidden="true">{'♥'.repeat(shown.hearts)}<s>{'♥'.repeat(3 - shown.hearts)}</s></span>
        </span>
      </p>
      {!waiting && <p key={shown.place} className="slide-place">{shown.place}</p>}
      {waiting && (
        <div className="screen-card slide-card" role="status">
          {shown.state === 'ready' && (
            <>
              <h2>The quick way down</h2>
              <p>Dodge the rocks, pines and yaks. Pick up lamps. Three knocks and you’re out.</p>
              <p className="slide-how"><span>Hold and drag to steer</span><span>← → keys work too</span></p>
            </>
          )}
          {shown.state === 'over' && (
            <>
              <h2>Stopped by {HIT[shown.hit] ?? 'the snow'}</h2>
              <p>You slid {shown.metres} of {LENGTH} metres and carried {shown.lamps} {shown.lamps === 1 ? 'lamp' : 'lamps'}.</p>
            </>
          )}
          {shown.state === 'home' && (
            <>
              <h2>Home before breakfast</h2>
              <p>All {LENGTH} metres, with {shown.lamps} {shown.lamps === 1 ? 'lamp' : 'lamps'} and {shown.hearts} {shown.hearts === 1 ? 'heart' : 'hearts'} left.</p>
            </>
          )}
          {best > 0 && <p className="slide-best">{fresh ? 'Your best yet' : `Your best: ${best} m`}</p>}
          <button ref={main} type="button" className="screen-button is-main" onClick={start}>
            {shown.state === 'ready' ? 'Slide' : 'Slide again'}
          </button>
          {shown.state !== 'ready' && <button type="button" className="screen-button ml-3" onClick={onClose}>Back to the tree</button>}
        </div>
      )}
    </div>
  );
}

