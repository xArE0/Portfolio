import { moonPhase } from '../lib/moon';
import { meteorRequests } from '../lib/meteors';
import { drawLabels, markerWidth } from './labels';
import { STOP_X, groundHeight, smoothstep, trailX } from './path';
import { QUAD_VERT, SCENE_FRAG, TYPE_FRAG } from './shaders';

/** Characters per family, from least to most ink. Rows of the atlas. */
const FAMILIES = [
  ' .,:;~+=*oxO8#%@',
  ' ..--~~~==≈≈≈≡≡≡',
  " .·'·:°•+*oo●●●●",
  '-/|\\-/|\\        ',
];
const FONT = '"Geist Mono", ui-monospace, "SF Mono", Menlo, Consolas, "DejaVu Sans Mono", monospace';

/** Character height in CSS pixels. Bigger screens get more characters, not bigger ones. */
const CHAR_PX = { phone: 7, desk: 9 };
/** Sharpest drawing scale, by how many times the grid has been coarsened. */
const MAX_DPR = [2, 2, 1.5, 1];
const SLOWEST_FRAME = 30;

export interface SceneOptions {
  name: string;
  marker: string;
  /** Number of windows to light in the hillside town. */
  windows: number;
  still: boolean;
}

export interface Scene {
  /**
   * Where the climb should be, 0 to 6, and how far down the canvas (CSS pixels)
   * the trail may sit before a text card would cover the @.
   */
  go: (progress: number, floor?: number) => void;
  /** Go there at once, with no walk. */
  jump: (progress: number, floor?: number) => void;
  setStill: (still: boolean) => void;
  stats: () => { cols: number; rows: number; frame: number };
  destroy: () => void;
}

type Uniforms = Record<string, WebGLUniformLocation | null>;

function program(gl: WebGL2RenderingContext, frag: string) {
  const make = (type: number, source: string) => {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    return shader;
  };
  const vs = make(gl.VERTEX_SHADER, QUAD_VERT);
  const fs = make(gl.FRAGMENT_SHADER, frag);
  const prog = gl.createProgram()!;
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    throw new Error(gl.getShaderInfoLog(fs) || gl.getProgramInfoLog(prog) || 'shader failed');
  }
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  const uniforms: Uniforms = {};
  const count = gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS) as number;
  for (let i = 0; i < count; i++) {
    const name = gl.getActiveUniform(prog, i)!.name.replace('[0]', '');
    uniforms[name] = gl.getUniformLocation(prog, name);
  }
  return { prog, uniforms };
}

function texture(gl: WebGL2RenderingContext, min: number, mag: number) {
  const tex = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, min);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, mag);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return tex;
}

function drawAtlas(cw: number, ch: number) {
  const canvas = document.createElement('canvas');
  canvas.width = cw * 16;
  canvas.height = ch * FAMILIES.length;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `600 ${Math.round(ch * 0.98)}px ${FONT}`;
  FAMILIES.forEach((row, r) => {
    [...row].forEach((char, c) => {
      ctx.save();
      ctx.beginPath();
      ctx.rect(c * cw, r * ch, cw, ch);
      ctx.clip();
      ctx.fillText(char, (c + 0.5) * cw, (r + 0.54) * ch);
      ctx.restore();
    });
  });
  return canvas;
}

function drawWalker() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, 128, 128);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.globalCompositeOperation = 'lighter';
  ctx.font = `700 96px ${FONT}`;
  ctx.shadowColor = '#0f0';
  ctx.shadowBlur = 16;
  ctx.fillStyle = '#0f0';
  ctx.fillText('@', 64, 64);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#f00';
  ctx.fillText('@', 64, 64);
  return canvas;
}

/** Start drawing the climb. Returns null when the browser has no WebGL 2. */
export function createScene(canvas: HTMLCanvasElement, options: SceneOptions): Scene | null {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power' });
  if (!gl) return null;

  const scene = program(gl, SCENE_FRAG);
  const type = program(gl, TYPE_FRAG);
  gl.bindVertexArray(gl.createVertexArray());
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);

  const ink = texture(gl, gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR);
  const kind = texture(gl, gl.NEAREST, gl.NEAREST);
  const atlas = texture(gl, gl.NEAREST, gl.NEAREST);
  const labels = texture(gl, gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR);
  const walker = texture(gl, gl.LINEAR, gl.LINEAR);
  const target = gl.createFramebuffer();

  let still = options.still;
  let width = 0, height = 0, dpr = 1, cw = 1, ch = 1, cols = 1, rows = 1;
  let coarser = 0;
  let wanted = 0, at = 0, last = 0, drawn = 0, clock = 20, frame = 16, slow = 0, raf = 0, moving = 0;
  let floor = Infinity, lift = 0;
  let intro = still ? 1 : 0, wind = 0.2, breeze = 0.2;
  const meteors: { x: number; y: number; age: number; wait: number; tail: number }[] = [];

  const upload = (tex: WebGLTexture, source: HTMLCanvasElement, mips = false) => {
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    if (mips) gl.generateMipmap(gl.TEXTURE_2D);
  };

  const words = () => {
    upload(labels, drawLabels(options.name, options.marker), true);
    upload(walker, drawWalker());
  };

  const measure = () => {
    width = canvas.clientWidth || innerWidth;
    height = canvas.clientHeight || innerHeight;
    dpr = Math.min(devicePixelRatio || 1, MAX_DPR[coarser]);
    const px = (width < 640 ? CHAR_PX.phone : CHAR_PX.desk) * 1.22 ** coarser;
    ch = Math.max(6, Math.round(px * dpr));
    cw = Math.max(4, Math.round(ch * 0.58));
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    cols = Math.ceil(canvas.width / cw);
    rows = Math.ceil(canvas.height / ch);
    for (const [tex, i] of [[ink, 0], [kind, 1]] as const) {
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, cols, rows, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, target);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, tex, 0);
    }
    upload(atlas, drawAtlas(cw, ch));
  };

  const frameOf = (step: number) => {
    const aspect = (cols * cw) / (rows * ch);
    const zoom = aspect < 0.75 ? 1.22 : aspect < 1.1 ? 1.1 : 1;
    const ground = 0.215 + (aspect < 0.95 ? 0.14 : 0.075) * (1 - smoothstep(0, 1, step));
    // a share of the screen height
    const wantLift = Math.min(0.45, Math.max(0, 1 - floor / height - ground));
    return { aspect, zoom, ground, wantLift };
  };

  const paint = () => {
    const { aspect, zoom, ground } = frameOf(at);
    const half = (aspect * zoom) / 2;
    const step = at;
    const wide = smoothstep(1.2, 1.5, aspect);
    // beside a text column the @ keeps to the open half of the screen
    // on a narrow one it stands a little left, so what lies ahead fits in view
    const lean = half * (wide > 0 ? 0.36 * wide : -0.26 * (1 - smoothstep(0.75, 1.2, aspect))) * smoothstep(0.25, 1, step);
    const x = trailX(step);
    const groundY = ground * zoom;
    const headY = groundY + 0.03;
    const stride = moving * Math.abs(Math.sin(x * 60)) * 0.006;

    gl.bindFramebuffer(gl.FRAMEBUFFER, target);
    gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
    gl.viewport(0, 0, cols, rows);
    gl.useProgram(scene.prog);
    const u = scene.uniforms;
    gl.uniform2f(u.uGrid, cols, rows);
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
    const m = new Float32Array(16).fill(-1);
    meteors.slice(0, 4).forEach((s, i) => m.set([s.x, s.y, s.wait > 0 ? -1 : s.age, s.tail], i * 4));
    gl.uniform4fv(u.uMeteor, m);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, labels);
    gl.uniform1i(u.uLabels, 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.bindTexture(gl.TEXTURE_2D, ink);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.useProgram(type.prog);
    const t = type.uniforms;
    [ink, kind, atlas, walker].forEach((tex, i) => {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, tex);
    });
    gl.uniform1i(t.uInk, 0);
    gl.uniform1i(t.uKind, 1);
    gl.uniform1i(t.uAtlas, 2);
    gl.uniform1i(t.uWalker, 3);
    gl.uniform2f(t.uCell, cw, ch);
    gl.uniform2f(t.uGrid, cols, rows);
    const unit = (rows * ch) / zoom;
    const size = Math.max(15 * dpr, unit * 0.026);
    gl.uniform4f(t.uAt, (cols * cw) / 2 + lean * unit, (headY + stride + lift * zoom) * unit, size, size);
    const blink = still || intro > 0.3 || Math.floor(clock * 2.2) % 2 === 0 ? 1 : 0.15;
    gl.uniform1f(t.uAtShown, blink);
    gl.uniform1f(t.uDawn, smoothstep(5.2, 6, step));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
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
      if (slow > 30 && coarser < 3) {
        coarser++;
        slow = 0;
        measure();
      }
    }
    drawn = now;
  };

  const run = () => {
    cancelAnimationFrame(raf);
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
    if (w === width && Math.abs(h - height) < 2) return;
    measure();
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

  measure();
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
    measure();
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
    stats: () => ({ cols, rows, frame }),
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
