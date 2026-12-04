import { useEffect, useRef } from 'react';
import { meteorRequests } from '../lib/meteors';
import { seeded } from '../lib/random';

interface Star {
  x: number;
  y: number;
  r: number;
  base: number;
  speed: number;
  offset: number;
  depth: number;
  warm: boolean;
}

interface Meteor {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
}

/** Fixed, full-viewport starfield with gentle twinkle, scroll parallax and shooting stars. */
export function Sky() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const rand = seeded(20260616);
    let stars: Star[] = [];
    const meteors: Meteor[] = [];
    let width = 0;
    let height = 0;
    let dpr = 1;
    let frame = 0;
    let nextMeteor = performance.now() + 4000;

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.round((width * height) / 3600);
      stars = Array.from({ length: count }, () => {
        const depth = rand();
        return {
          x: rand() * width,
          y: rand() * height * 1.6,
          r: 0.25 + depth * depth * 1.25,
          base: 0.25 + rand() * 0.6,
          speed: 0.4 + rand() * 1.6,
          offset: rand() * Math.PI * 2,
          depth,
          warm: rand() < 0.18,
        };
      });
      if (reduced) draw(performance.now());
    };

    const spawn = () => {
      const fromLeft = Math.random() < 0.5;
      const speed = 9 + Math.random() * 6;
      const angle = (fromLeft ? 0.35 : Math.PI - 0.35) + (Math.random() - 0.5) * 0.3;
      meteors.push({
        x: fromLeft ? Math.random() * width * 0.6 : width * 0.4 + Math.random() * width * 0.6,
        y: Math.random() * height * 0.35,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0,
        max: 50 + Math.random() * 30,
      });
    };

    const draw = (t: number) => {
      ctx.clearRect(0, 0, width, height);
      const scroll = window.scrollY;
      for (const s of stars) {
        const y = (((s.y - scroll * (0.05 + s.depth * 0.15)) % (height * 1.6)) + height * 1.6) % (height * 1.6);
        if (y > height + 2) continue;
        const twinkle = reduced ? 1 : 0.65 + 0.35 * Math.sin(t * 0.001 * s.speed + s.offset);
        ctx.globalAlpha = s.base * twinkle;
        ctx.fillStyle = s.warm ? '#ffd9a0' : '#e9ecff';
        ctx.beginPath();
        ctx.arc(s.x, y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      for (let i = meteors.length - 1; i >= 0; i--) {
        const m = meteors[i];
        m.life++;
        m.x += m.vx;
        m.y += m.vy;
        const fade = Math.sin((m.life / m.max) * Math.PI);
        const grad = ctx.createLinearGradient(m.x, m.y, m.x - m.vx * 9, m.y - m.vy * 9);
        grad.addColorStop(0, `rgba(255, 236, 200, ${0.9 * fade})`);
        grad.addColorStop(1, 'rgba(255, 236, 200, 0)');
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(m.x, m.y);
        ctx.lineTo(m.x - m.vx * 9, m.y - m.vy * 9);
        ctx.stroke();
        if (m.life >= m.max) meteors.splice(i, 1);
      }
    };

    const loop = (t: number) => {
      if (!reduced && t > nextMeteor && !document.hidden) {
        spawn();
        nextMeteor = t + 7000 + Math.random() * 12000;
      }
      draw(t);
      frame = requestAnimationFrame(loop);
    };

    const onLaunch = (e: Event) => {
      const n = (e as CustomEvent<number>).detail;
      for (let i = 0; i < n; i++) setTimeout(spawn, i * 140);
      if (reduced) {
        cancelAnimationFrame(frame);
        const until = performance.now() + n * 140 + 1600;
        const run = (t: number) => {
          draw(t);
          if (t < until) frame = requestAnimationFrame(run);
          else draw(t);
        };
        frame = requestAnimationFrame(run);
      }
    };

    resize();
    window.addEventListener('resize', resize);
    meteorRequests.addEventListener('launch', onLaunch);
    if (reduced) {
      const redraw = () => draw(performance.now());
      window.addEventListener('scroll', redraw, { passive: true });
      return () => {
        window.removeEventListener('resize', resize);
        window.removeEventListener('scroll', redraw);
        meteorRequests.removeEventListener('launch', onLaunch);
        cancelAnimationFrame(frame);
      };
    }
    frame = requestAnimationFrame(loop);
    return () => {
      window.removeEventListener('resize', resize);
      meteorRequests.removeEventListener('launch', onLaunch);
      cancelAnimationFrame(frame);
    };
  }, []);

  return <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10" />;
}
