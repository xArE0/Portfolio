import { useEffect, useRef, useState } from 'react';
import { BRANCHES } from '../branches';
import { CONTACT } from '../lib/contact';
import { createScene, type BranchSpot, type Scene } from '../scene/engine';
import { progressAt } from '../scene/path';
import { projectsAt, stoneMark, STOPS } from '../story';

const REDUCED = '(prefers-reduced-motion: reduce)';
/** Screens with no room beside the text: the scene keeps the top part, cards scroll below it. */
const NARROW = '(max-aspect-ratio: 5/4)';
const SCENE_SHARE = 0.42;

interface ClimbProps {
  onStop: (index: number) => void;
  onProgress: (progress: number) => void;
  onTree: (spots: BranchSpot[], near: number) => void;
  /** The branch to light up, or -1. */
  hot: number;
  paused: boolean;
}

/** The fixed scene behind the page. It is decoration: everything it shows is also real text. */
export function Climb({ onStop, onProgress, onTree, hot, paused }: ClimbProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<Scene | null>(null);
  const [failed, setFailed] = useState(false);
  const [life, setLife] = useState(0);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const motion = matchMedia(REDUCED);
    const narrow = matchMedia(NARROW);
    const cards = [...document.querySelectorAll<HTMLElement>('.panel')];
    let scene: Scene | null = null;
    try {
      scene = createScene(canvas, {
        name: CONTACT.name,
        marker: stoneMark(),
        windows: projectsAt('town').length,
        lamps: BRANCHES.map(b => b.lamp),
        onTree,
        still: motion.matches,
      });
    } catch (error) {
      console.error(error);
    }
    sceneRef.current = scene;
    if (!scene) {
      queueMicrotask(() => setFailed(true));
    }
    document.documentElement.classList.toggle('no-scene', !scene);

    let queued = 0;
    let first = true;
    const read = () => {
      queued = 0;
      const y = window.scrollY;
      const spans = STOPS.map(s => {
        const box = document.getElementById(s.id)?.getBoundingClientRect();
        return { top: (box?.top ?? 0) + y, bottom: (box?.bottom ?? 0) + y };
      });
      const line = Math.round(window.innerHeight * SCENE_SHARE);
      document.documentElement.style.setProperty('--line', `${line}px`);
      let floor = Infinity;
      for (const card of cards) {
        const box = card.getBoundingClientRect();
        const cut = narrow.matches && scene ? Math.max(0, line - box.top) : 0;
        card.style.setProperty('--cut', `${Math.min(cut, box.height + 40)}px`);
        card.toggleAttribute('data-cut', cut > 0);
        card.toggleAttribute('data-stuck', cut > 16);
        if (!narrow.matches || box.top > window.innerHeight) continue;
        // the card pushes the trail up as it arrives, and lets it down once it has gone
        const past = Math.max(0, line - box.bottom);
        if (past < line) floor = Math.min(floor, Math.max(box.top, line) - 14 + past * 1.6);
      }
      const progress = progressAt(y, window.innerHeight, spans);
      if (first) scene?.jump(progress, floor);
      else scene?.go(progress, floor);
      first = false;
      onProgress(progress);
      onStop(Math.round(progress));
    };
    const onScroll = () => {
      queued ||= requestAnimationFrame(read);
    };
    const onMotion = () => scene?.setStill(motion.matches);
    const observer = new ResizeObserver(onScroll);
    observer.observe(document.body);
    window.addEventListener('scroll', onScroll, { passive: true });
    motion.addEventListener('change', onMotion);
    // the browser can take the GPU away from a page in the background
    const onRestored = () => setLife(n => n + 1);
    canvas.addEventListener('webglcontextrestored', onRestored);
    if (import.meta.env.DEV) Object.assign(window, { climb: scene });
    read();
    return () => {
      cancelAnimationFrame(queued);
      observer.disconnect();
      window.removeEventListener('scroll', onScroll);
      motion.removeEventListener('change', onMotion);
      canvas.removeEventListener('webglcontextrestored', onRestored);
      scene?.destroy();
      sceneRef.current = null;
    };
  }, [onStop, onProgress, onTree, life]);

  useEffect(() => sceneRef.current?.setHot(hot), [hot, life]);
  useEffect(() => sceneRef.current?.setPaused(paused), [paused, life]);

  return failed ? null : <canvas ref={ref} aria-hidden="true" className="fixed inset-x-0 top-0 -z-10 h-lvh w-full" />;
}
