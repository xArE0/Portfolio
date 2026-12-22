import { moonPhase } from '../lib/moon';
import { meteorRequests } from '../lib/meteors';
import { createGlyphs } from './glyphs';
import { drawLabels, markerWidth } from './labels';
import { groundHeight, smoothstep, STOP_X, SUMMIT, trailX, TREE_SLOTS, TREE_X } from './path';
import { SCENE_FRAG } from './shaders';

const SLOWEST_FRAME = 30;

/** Where a branch of the summit tree is on the screen, in CSS pixels. */
export interface BranchSpot {
  x: number;
  y: number;
}

export interface SceneOptions {
  name: string;
  marker: string;
  /** Number of windows to light in the hillside town. */
  windows: number;
  /** Lamp colours of the branches that open something, red, green and blue from 0 to 1. */
  lamps: readonly (readonly [number, number, number])[];
  /** Told where the branches are whenever they move, and how close the tree is, 0 to 1. */
  onTree?: (spots: BranchSpot[], near: number) => void;
  still: boolean;
}

export interface Scene {
  /**
   * Where the climb should be, 0 to the last stop, and how far down the canvas (CSS pixels)
   * the trail may sit before a text card would cover the @.
   */
  go: (progress: number, floor?: number) => void;
  /** Go there at once, with no walk. */
  jump: (progress: number, floor?: number) => void;
  setStill: (still: boolean) => void;
  /** Stop drawing while something else fills the screen. */
  setPaused: (paused: boolean) => void;
  /** Light up one branch, or none with -1. */
  setHot: (branch: number) => void;
  stats: () => { cols: number; rows: number; frame: number };
  destroy: () => void;
}

/** Start drawing the climb. Returns null when the browser has no WebGL 2. */
export function createScene(canvas: HTMLCanvasElement, options: SceneOptions): Scene | null {
  const glyphs = createGlyphs(canvas, SCENE_FRAG);
  if (!glyphs) return null;
  const { gl, grid } = glyphs;
  const labels = glyphs.texture(gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR);
  const lampColours = new Float32Array(TREE_SLOTS.length * 3);
  options.lamps.slice(0, TREE_SLOTS.length).forEach((rgb, i) => lampColours.set(rgb, i * 3));
  const branches = Math.min(options.lamps.length, TREE_SLOTS.length);

  let still = options.still;
  let wanted = 0, at = 0, last = 0, drawn = 0, clock = 20, frame = 16, slow = 0, raf = 0, moving = 0;
  let floor = Infinity, lift = 0, paused = false, hot = -1, warm = 0;
  let wasNear = 0;
  let intro = still ? 1 : 0, wind = 0.2, breeze = 0.2;
  const meteors: { x: number; y: number; age: number; wait: number; tail: number }[] = [];

  const words = () => glyphs.upload(labels, drawLabels(options.name, options.marker), true);

  const frameOf = (step: number) => {
    const { cols, rows, cw, ch, height } = grid;
    const aspect = (cols * cw) / (rows * ch);
    const tall = aspect < 0.95;
    // the last stretch is no walk: the camera steps closer to the tree
    const near = smoothstep(SUMMIT, SUMMIT + 1, step);
    const zoom = (aspect < 0.75 ? 1.22 : aspect < 1.1 ? 1.1 : 1) - (tall ? 0.08 : 0.1) * near;
    const ground = 0.215 + (tall ? 0.14 : 0.075) * (1 - smoothstep(0, 1, step)) + (tall ? 0.085 : -0.06) * near;
    // a share of the screen height
    const wantLift = Math.min(0.45, Math.max(0, 1 - floor / height - ground));
    return { aspect, zoom, ground, wantLift, near };
  };

  const paint = () => {
    const { cols, rows, cw, ch, dpr, width, height } = grid;
    const { aspect, zoom, ground, near } = frameOf(at);
    const half = (aspect * zoom) / 2;
    const step = Math.min(SUMMIT, at);
    const wide = smoothstep(1.2, 1.5, aspect);
    // beside a text column the @ keeps to the open half of the screen
    // on a narrow one it stands a little left, so what lies ahead fits in view
    const beside = half * (wide > 0 ? 0.36 * wide : -0.26 * (1 - smoothstep(0.75, 1.2, aspect))) * smoothstep(0.25, 1, step);
    const lean = beside + (half * 0.2 * wide - TREE_X + STOP_X[SUMMIT] - beside) * near;
    const x = trailX(step);
    const groundY = ground * zoom;
    const headY = groundY + 0.03;
    const stride = moving * Math.abs(Math.sin(x * 60)) * 0.006;
    const unit = (rows * ch) / zoom;
    const size = Math.max(15 * dpr, unit * 0.026);
    const blink = still || intro > 0.3 || Math.floor(clock * 2.2) % 2 === 0 ? 1 : 0.15;

    glyphs.paint(
      (_, u) => {
        gl.uniform1f(u.uAspect, aspect);
        gl.uniform1f(u.uZoom, zoom);
        gl.uniform1f(u.uTime, clock);
        gl.uniform1f(u.uStep, step);
        gl.uniform1f(u.uIntro, intro);
        gl.uniform1f(u.uWind, wind);
        gl.uniform1f(u.uSpread, Math.min(1, half / 0.86));
        gl.uniform1f(u.uMoon, moonPhase(Date.now()).phase);
        gl.uniform1f(u.uGroundY, groundY);
        gl.uniform1f(u.uLift, lift * zoom);
        gl.uniform1f(u.uBuilt, options.windows);
        gl.uniform1f(u.uMark, markerWidth(options.marker));
        gl.uniform2f(u.uCam, x - lean, groundHeight(x));
        gl.uniform2f(u.uHead, lean, headY);
        gl.uniform2fv(u.uSlot, TREE_SLOTS.flat());
        gl.uniform3fv(u.uLamp, lampColours);
        gl.uniform1i(u.uBranches, branches);
        gl.uniform1i(u.uHot, hot);
        gl.uniform1f(u.uWarm, still && hot >= 0 ? 1 : warm);
        const m = new Float32Array(16).fill(-1);
        meteors.slice(0, 4).forEach((s, i) => m.set([s.x, s.y, s.wait > 0 ? -1 : s.age, s.tail], i * 4));
        gl.uniform4fv(u.uMeteor, m);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, labels);
        gl.uniform1i(u.uLabels, 0);
      },
      { x: (cols * cw) / 2 + lean * unit, y: (headY + stride + lift * zoom) * unit, size, shown: blink },
      smoothstep(5.2, 6, step),
    );

    if (options.onTree && (near > 0 || wasNear > 0)) {
      const base = groundY + groundHeight(TREE_X) - groundHeight(x) + lift * zoom;
      options.onTree(
        TREE_SLOTS.slice(0, branches).map(([sx, sy]) => ({
          x: width / 2 + ((TREE_X + sx - x + lean) / zoom) * height,
          y: height - ((base + sy) / zoom) * height,
        })),
        near,
      );
    }
    wasNear = near;
  };

  const tick = (now: number) => {
    raf = requestAnimationFrame(tick);
    const gap = now - last;
    const { wantLift } = frameOf(at);
    const travel = Math.abs(wanted - at) > 0.0005 || Math.abs(wantLift - lift) > 0.001;
    // 30 frames a second is plenty for snow; walking gets the full rate
    if (!travel && now - drawn < SLOWEST_FRAME && intro >= 1) return;
    last = now;
    const dt = Math.min(0.05, gap / 1000);
    clock += dt;
    intro = Math.min(1, intro + dt / (wanted > 0.15 ? 1 : 4.2));
    const before = at;
    at += (wanted - at) * Math.min(1, dt * 7);
    if (Math.abs(wanted - at) < 0.0004) at = wanted;
    lift += (wantLift - lift) * Math.min(1, dt * 14);
    moving += ((Math.abs(at - before) > 0.0004 ? 1 : 0) - moving) * Math.min(1, dt * 8);
    wind += (breeze + 0.15 * Math.sin(clock * 0.31) - wind) * Math.min(1, dt * 1.4);
    warm += ((hot >= 0 ? 1 : 0) - warm) * Math.min(1, dt * 10);
    for (const s of meteors) {
      if (s.wait > 0) s.wait -= dt;
      else s.age += dt * 0.85;
    }
    while (meteors.length && meteors[0].age > 0.9) meteors.shift();
    paint();
    // measure real pace, and use fewer characters if the device can't keep up
    if (drawn && gap < 400) {
      frame += (gap - frame) * 0.05;
      slow = travel && gap > 40 ? slow + 1 : Math.max(0, slow - 0.5);
      if (slow > 30) {
        glyphs.coarsen();
        slow = 0;
      }
    }
    drawn = now;
  };

  const run = () => {
    cancelAnimationFrame(raf);
    if (paused) return;
    if (still) {
      at = wanted = Math.round(wanted);
      lift = frameOf(at).wantLift;
      intro = 1;
      moving = 0;
      paint();
    } else if (!document.hidden) {
      last = performance.now();
      drawn = 0;
      raf = requestAnimationFrame(tick);
    }
  };

  const onResize = () => {
    // phone browsers resize when the address bar slides; ignore the small ones
    const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight;
    if (w === grid.width && Math.abs(h - grid.height) < 2) return;
    glyphs.measure();
    paint();
  };
  const onPointer = (e: PointerEvent) => {
    if (e.pointerType === 'mouse') breeze = (e.clientX / innerWidth - 0.5) * 1.6;
  };
  const onMeteors = (e: Event) => {
    if (still) return;
    const count = Math.min(24, (e as CustomEvent<number>).detail);
    for (let i = 0; i < count; i++) {
      meteors.push({ x: Math.random() * 0.8, y: 0.68 + Math.random() * 0.3, age: 0, wait: i * 0.28, tail: 0.14 + Math.random() * 0.2 });
    }
  };
  const onLost = (e: Event) => {
    e.preventDefault();
    cancelAnimationFrame(raf);
  };

  words();
  const observer = new ResizeObserver(onResize);
  observer.observe(canvas);
  document.addEventListener('visibilitychange', run);
  window.addEventListener('pointermove', onPointer, { passive: true });
  meteorRequests.addEventListener('launch', onMeteors);
  canvas.addEventListener('webglcontextlost', onLost);
  let gone = false;
  document.fonts?.load(`600 16px "Geist Mono"`).then(() => {
    if (gone) return;
    words();
    glyphs.retype();
    if (still) paint();
  });
  run();

  return {
    go: (progress, limit = Infinity) => {
      wanted = Math.min(STOP_X.length - 1, Math.max(0, progress));
      const moved = Math.abs(limit - floor) > 1;
      floor = limit;
      if (still && (Math.round(wanted) !== at || moved)) run();
    },
    jump: (progress, limit = Infinity) => {
      at = wanted = Math.min(STOP_X.length - 1, Math.max(0, progress));
      floor = limit;
      lift = frameOf(at).wantLift;
      if (still) at = wanted = Math.round(wanted);
      intro = progress > 0.05 ? 1 : intro;
      paint();
    },
    setStill: value => {
      still = value;
      run();
    },
    setPaused: value => {
      if (paused === value) return;
      paused = value;
      run();
    },
    setHot: branch => {
      hot = branch;
      if (still) run();
    },
    stats: () => ({ cols: grid.cols, rows: grid.rows, frame }),
    destroy: () => {
      gone = true;
      cancelAnimationFrame(raf);
      observer.disconnect();
      document.removeEventListener('visibilitychange', run);
      window.removeEventListener('pointermove', onPointer);
      meteorRequests.removeEventListener('launch', onMeteors);
      canvas.removeEventListener('webglcontextlost', onLost);
    },
  };
}
