import React, { useEffect, useRef } from 'react';
import type { LiveKind } from '../lib/wallpapers';
import { useSystem } from '../system';

interface Particle { x: number; y: number; vx: number; vy: number; r: number }

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const hexToRgb = (hex: string) => {
  const m = /^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(hex.trim());
  return m ? `${parseInt(m[1], 16)}, ${parseInt(m[2], 16)}, ${parseInt(m[3], 16)}` : '0, 120, 212';
};

/** Runs `draw` every frame on a canvas sized to its parent. Draws a single frame for reduced-motion users. */
function useCanvasLoop(draw: (ctx: CanvasRenderingContext2D, w: number, h: number, dt: number, t: number) => void, onResize?: (w: number, h: number) => void) {
  const ref = useRef<HTMLCanvasElement>(null);
  const drawRef = useRef(draw);
  const resizeRef = useRef(onResize);
  useEffect(() => {
    drawRef.current = draw;
    resizeRef.current = onResize;
  });

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    let w = 0;
    let h = 0;
    const resize = () => {
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      resizeRef.current?.(w, h);
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);

    if (reducedMotion()) {
      drawRef.current(ctx, w, h, 0, 0);
      return () => observer.disconnect();
    }

    let raf = 0;
    let last = performance.now();
    const start = last;
    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (w && h) drawRef.current(ctx, w, h, dt, (now - start) / 1000);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
    };
  }, []);

  return ref;
}

const Constellation: React.FC = () => {
  const { accent } = useSystem();
  const rgb = hexToRgb(accent);
  const particles = useRef<Particle[]>([]);
  const mouse = useRef<{ x: number; y: number } | null>(null);
  const pulses = useRef<{ x: number; y: number; age: number }[]>([]);

  const seed = (w: number, h: number) => {
    const count = Math.min(120, Math.max(30, Math.round((w * h) / 13000)));
    particles.current = Array.from({ length: count }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      vx: (Math.random() - 0.5) * 18,
      vy: (Math.random() - 0.5) * 18,
      r: Math.random() * 1.6 + 0.8,
    }));
  };

  const canvasRef = useCanvasLoop((ctx, w, h, dt) => {
    ctx.clearRect(0, 0, w, h);
    const ps = particles.current;
    const m = mouse.current;
    const LINK = 130;

    pulses.current = pulses.current.filter(p => (p.age += dt) < 1);

    for (const p of ps) {
      if (m) {
        const dx = p.x - m.x;
        const dy = p.y - m.y;
        const d = Math.hypot(dx, dy);
        if (d < 140 && d > 0.1) {
          // Gentle repulsion keeps a halo around the cursor.
          p.vx += (dx / d) * 40 * dt;
          p.vy += (dy / d) * 40 * dt;
        }
      }
      for (const pulse of pulses.current) {
        const dx = p.x - pulse.x;
        const dy = p.y - pulse.y;
        const d = Math.hypot(dx, dy);
        const ring = pulse.age * 400;
        if (Math.abs(d - ring) < 30 && d > 0.1) {
          p.vx += (dx / d) * 220 * dt;
          p.vy += (dy / d) * 220 * dt;
        }
      }
      const speed = Math.hypot(p.vx, p.vy);
      const max = 60;
      if (speed > max) {
        p.vx *= max / speed;
        p.vy *= max / speed;
      } else if (speed > 12) {
        p.vx *= 1 - dt * 0.6;
        p.vy *= 1 - dt * 0.6;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.x < -10) p.x = w + 10;
      if (p.x > w + 10) p.x = -10;
      if (p.y < -10) p.y = h + 10;
      if (p.y > h + 10) p.y = -10;
    }

    ctx.lineWidth = 0.7;
    for (let i = 0; i < ps.length; i++) {
      const a = ps[i];
      for (let j = i + 1; j < ps.length; j++) {
        const b = ps[j];
        const dx = a.x - b.x;
        if (dx > LINK || dx < -LINK) continue;
        const d = Math.hypot(dx, a.y - b.y);
        if (d < LINK) {
          ctx.strokeStyle = `rgba(${rgb}, ${(1 - d / LINK) * 0.45})`;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
      if (m) {
        const d = Math.hypot(a.x - m.x, a.y - m.y);
        if (d < 200) {
          ctx.strokeStyle = `rgba(255, 255, 255, ${(1 - d / 200) * 0.25})`;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(m.x, m.y);
          ctx.stroke();
        }
      }
    }

    for (const p of ps) {
      ctx.fillStyle = `rgba(${rgb}, 0.9)`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }

    for (const pulse of pulses.current) {
      ctx.strokeStyle = `rgba(${rgb}, ${0.4 * (1 - pulse.age)})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(pulse.x, pulse.y, pulse.age * 400, 0, Math.PI * 2);
      ctx.stroke();
    }
  }, seed);

  useEffect(() => {
    const local = (e: PointerEvent) => {
      const rect = canvasRef.current?.getBoundingClientRect();
      if (!rect) return null;
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      return x >= 0 && y >= 0 && x <= rect.width && y <= rect.height ? { x, y } : null;
    };
    const move = (e: PointerEvent) => (mouse.current = local(e));
    const down = (e: PointerEvent) => {
      const target = e.target as HTMLElement;
      // Only ripple when clicking the bare desktop, not windows or panels.
      if (target.closest('[data-window], button, a, input, textarea')) return;
      const p = local(e);
      if (p) pulses.current.push({ ...p, age: 0 });
    };
    const leave = () => (mouse.current = null);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerdown', down);
    document.addEventListener('pointerleave', leave);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerdown', down);
      document.removeEventListener('pointerleave', leave);
    };
  }, [canvasRef]);

  return <canvas ref={canvasRef} className="absolute inset-0 w-full h-full pointer-events-none" />;
};

const Synthwave: React.FC = () => {
  const stars = useRef<{ x: number; y: number; r: number; phase: number }[]>([]);

  const canvasRef = useCanvasLoop((ctx, w, h, _dt, t) => {
    const horizon = h * 0.62;
    const cx = w / 2;

    const sky = ctx.createLinearGradient(0, 0, 0, horizon);
    sky.addColorStop(0, '#12002a');
    sky.addColorStop(0.55, '#42106b');
    sky.addColorStop(1, '#ff2e88');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, horizon);

    for (const s of stars.current) {
      ctx.fillStyle = `rgba(255,255,255,${0.35 + 0.35 * Math.sin(t * 2 + s.phase)})`;
      ctx.fillRect(s.x * w, s.y * horizon * 0.8, s.r, s.r);
    }

    // Striped sun sitting on the horizon.
    const sunR = Math.min(w, h) * 0.17;
    const sunY = horizon - sunR * 0.35;
    const sun = ctx.createLinearGradient(0, sunY - sunR, 0, sunY + sunR);
    sun.addColorStop(0, '#ffd166');
    sun.addColorStop(0.5, '#ff8a5b');
    sun.addColorStop(1, '#ff2e88');
    ctx.save();
    ctx.shadowColor = '#ff4f81';
    ctx.shadowBlur = 60;
    ctx.fillStyle = sun;
    ctx.beginPath();
    ctx.arc(cx, sunY, sunR, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#42106b';
    for (let i = 0; i < 6; i++) {
      const y = sunY + sunR * (0.1 + i * 0.16) + ((t * 6) % (sunR * 0.16));
      const thickness = 2 + i * 1.6;
      if (y < horizon) ctx.fillRect(cx - sunR, y, sunR * 2, thickness);
    }

    const ground = ctx.createLinearGradient(0, horizon, 0, h);
    ground.addColorStop(0, '#1a0033');
    ground.addColorStop(1, '#05000f');
    ctx.fillStyle = ground;
    ctx.fillRect(0, horizon, w, h - horizon);

    ctx.save();
    ctx.strokeStyle = '#ff2e88';
    ctx.shadowColor = '#ff2e88';
    ctx.shadowBlur = 8;
    const rows = 16;
    const scroll = (t * 0.35) % 1;
    for (let i = 0; i < rows; i++) {
      const f = (i + scroll) / rows;
      const y = horizon + (h - horizon) * Math.pow(f, 2.2);
      ctx.globalAlpha = Math.min(1, f * 2.5);
      ctx.lineWidth = 0.6 + f * 1.4;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    ctx.globalAlpha = 0.85;
    ctx.lineWidth = 1;
    const cols = 14;
    for (let k = -cols; k <= cols; k++) {
      ctx.beginPath();
      ctx.moveTo(cx + k * (w / cols) * 0.06, horizon);
      ctx.lineTo(cx + k * (w / cols) * 1.6, h);
      ctx.stroke();
    }
    ctx.restore();

    ctx.fillStyle = '#ff2e88';
    ctx.globalAlpha = 0.6;
    ctx.fillRect(0, horizon - 1, w, 2);
    ctx.globalAlpha = 1;
  }, () => {
    if (!stars.current.length) {
      stars.current = Array.from({ length: 90 }, () => ({ x: Math.random(), y: Math.random(), r: Math.random() < 0.15 ? 2 : 1, phase: Math.random() * Math.PI * 2 }));
    }
  });

  return <canvas ref={canvasRef} className="absolute inset-0 w-full h-full pointer-events-none" />;
};

const Aurora: React.FC = () => (
  <div className="absolute inset-0 overflow-hidden pointer-events-none">
    <div className="aurora-blob" style={{ background: 'var(--color-win11-blue)', top: '-20%', left: '-10%', animationDuration: '22s' }} />
    <div className="aurora-blob" style={{ background: '#8b5cf6', top: '10%', right: '-15%', animationDuration: '28s', animationDelay: '-6s' }} />
    <div className="aurora-blob" style={{ background: '#14b8a6', bottom: '-25%', left: '20%', animationDuration: '32s', animationDelay: '-12s' }} />
    <div className="aurora-blob" style={{ background: '#ec4899', bottom: '-10%', right: '10%', animationDuration: '26s', animationDelay: '-3s', opacity: 0.35 }} />
    <div className="absolute inset-0" style={{ backgroundImage: 'radial-gradient(rgba(255,255,255,0.05) 1px, transparent 1px)', backgroundSize: '3px 3px' }} />
  </div>
);

export const LiveWallpaper: React.FC<{ kind?: LiveKind }> = ({ kind }) => {
  if (kind === 'constellation') return <Constellation />;
  if (kind === 'synthwave') return <Synthwave />;
  if (kind === 'aurora') return <Aurora />;
  return null;
};
