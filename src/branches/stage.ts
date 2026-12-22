import { moonPhase } from '../lib/moon';
import { createGlyphs, type Uniforms, type Walker } from '../scene/glyphs';

/** The size of the picture. World units: 1 is one screen height, before zoom. */
export interface View {
  width: number;
  height: number;
  aspect: number;
  zoom: number;
  /** Half the visible width, in world units. */
  half: number;
  /** Seconds since the screen opened. */
  clock: number;
}

export interface StageOptions {
  frag: string;
  still: boolean;
  /** Pull back on narrow screens, so the same things fit. */
  zoom: (aspect: number) => number;
  /** Move things along by dt seconds. Return true while the full frame rate is worth it. */
  move?: (dt: number, view: View) => boolean;
  set: (gl: WebGL2RenderingContext, u: Uniforms, view: View) => void;
  /** Where the @ is, in world units, and its half size. */
  walker?: (view: View) => { x: number; y: number; size: number; shown: number } | null;
  dawn?: () => number;
  /** After every drawing, to line up buttons and text with it. */
  after?: (view: View) => void;
}

export interface Stage {
  view: View;
  /** Draw now. With reduced motion this is the only time anything is drawn. */
  redraw: () => void;
  /** Set how a still stage behaves: a game that has started has to move. */
  setStill: (still: boolean) => void;
  stats: () => { cols: number; rows: number; frame: number };
  destroy: () => void;
}

const IDLE_FRAME = 30;

/** One full-screen drawing in characters, opened from a branch. Null without WebGL 2. */
export function createStage(canvas: HTMLCanvasElement, options: StageOptions): Stage | null {
  const glyphs = createGlyphs(canvas, options.frag);
  if (!glyphs) return null;
  const { gl, grid } = glyphs;
  const view: View = { width: 0, height: 0, aspect: 1, zoom: 1, half: 0.5, clock: 0 };
  let still = options.still, raf = 0, last = 0, drawn = 0, frame = 16, slow = 0;

  const resize = () => {
    view.width = grid.width;
    view.height = grid.height;
    view.aspect = (grid.cols * grid.cw) / (grid.rows * grid.ch);
    view.zoom = options.zoom(view.aspect);
    view.half = (view.aspect * view.zoom) / 2;
  };

  const paint = () => {
    const unit = (grid.rows * grid.ch) / view.zoom;
    const at = options.walker?.(view);
    const walker: Walker | null = at
      ? { x: (grid.cols * grid.cw) / 2 + at.x * unit, y: at.y * unit, size: Math.max(15 * grid.dpr, at.size * unit), shown: at.shown }
      : null;
    glyphs.paint(
      (_, u) => {
        gl.uniform1f(u.uAspect, view.aspect);
        gl.uniform1f(u.uZoom, view.zoom);
        gl.uniform1f(u.uTime, 20 + view.clock);
        gl.uniform1f(u.uIntro, 1);
        gl.uniform1f(u.uWind, 0.25 + 0.15 * Math.sin(view.clock * 0.31));
        gl.uniform1f(u.uSpread, Math.min(1, view.half / 0.86));
        gl.uniform1f(u.uMoon, moonPhase(Date.now()).phase);
        gl.uniform4fv(u.uMeteor, new Float32Array(16).fill(-1));
        options.set(gl, u, view);
      },
      walker,
      options.dawn?.(),
    );
    options.after?.(view);
  };

  const tick = (now: number) => {
    raf = requestAnimationFrame(tick);
    const gap = now - last;
    if (now - drawn < IDLE_FRAME && !busy) return;
    last = now;
    const dt = Math.min(0.05, gap / 1000);
    view.clock += dt;
    busy = options.move?.(dt, view) ?? false;
    paint();
    if (drawn && gap < 400) {
      frame += (gap - frame) * 0.05;
      slow = busy && gap > 40 ? slow + 1 : Math.max(0, slow - 0.5);
      if (slow > 30) {
        glyphs.coarsen();
        resize();
        slow = 0;
      }
    }
    drawn = now;
  };
  let busy = false;

  const run = () => {
    cancelAnimationFrame(raf);
    if (still) {
      options.move?.(0, view);
      paint();
    } else if (!document.hidden) {
      last = performance.now();
      drawn = 0;
      raf = requestAnimationFrame(tick);
    }
  };
  const onResize = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || (w === grid.width && Math.abs(h - grid.height) < 2)) return;
    glyphs.measure();
    resize();
    paint();
  };
  const onLost = (e: Event) => {
    e.preventDefault();
    cancelAnimationFrame(raf);
  };

  resize();
  const observer = new ResizeObserver(onResize);
  observer.observe(canvas);
  document.addEventListener('visibilitychange', run);
  canvas.addEventListener('webglcontextlost', onLost);
  run();

  return {
    view,
    redraw: () => {
      if (still) run();
    },
    setStill: value => {
      if (still === value) return;
      still = value;
      run();
    },
    stats: () => ({ cols: grid.cols, rows: grid.rows, frame }),
    destroy: () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      document.removeEventListener('visibilitychange', run);
      canvas.removeEventListener('webglcontextlost', onLost);
      // give the memory back at once, unless the canvas is about to be used again
      setTimeout(() => {
        if (!canvas.isConnected) gl.getExtension('WEBGL_lose_context')?.loseContext();
      });
    },
  };
}
