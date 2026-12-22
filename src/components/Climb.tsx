import { useEffect, useRef, useState } from 'react';
import { CONTACT } from '../lib/contact';
import { createScene, type Scene } from '../scene/engine';
import { progressAt } from '../scene/path';
import { projectsAt, stoneMark, STOPS } from '../story';

const REDUCED = '(prefers-reduced-motion: reduce)';

interface ClimbProps {
  onStop: (index: number) => void;
  onProgress: (progress: number) => void;
}

/** The fixed scene behind the page. It is decoration: everything it shows is also real text. */
export function Climb({ onStop, onProgress }: ClimbProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const motion = matchMedia(REDUCED);
    let scene: Scene | null = null;
    try {
      scene = createScene(canvas, {
        name: CONTACT.name,
        marker: stoneMark(),
        windows: projectsAt('town').length,
        still: motion.matches,
      });
    } catch (error) {
      console.error(error);
    }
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
      const progress = progressAt(y, window.innerHeight, spans);
      if (first) scene?.jump(progress);
      else scene?.go(progress);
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
    if (import.meta.env.DEV) Object.assign(window, { climb: scene });
    read();
    return () => {
      cancelAnimationFrame(queued);
      observer.disconnect();
      window.removeEventListener('scroll', onScroll);
      motion.removeEventListener('change', onMotion);
      scene?.destroy();
    };
  }, [onStop, onProgress]);

  return failed ? null : <canvas ref={ref} aria-hidden="true" className="fixed inset-0 -z-10 h-lvh w-full" />;
}
