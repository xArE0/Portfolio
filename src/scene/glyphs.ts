import { QUAD_VERT, TYPE_FRAG } from './shaders';

/**
 * The machinery every scene shares: a grid of character cells sized to the
 * screen, a pass that paints it with a shader, and a pass that types it out.
 */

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
export type Uniforms = Record<string, WebGLUniformLocation | null>;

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


/** The large @, in device pixels from the bottom left. */
export interface Walker {
  x: number;
  y: number;
  size: number;
  shown: number;
}

export interface Glyphs {
  /** Set again by measure(). Sizes are device pixels, except width and height. */
  grid: { width: number; height: number; dpr: number; cw: number; ch: number; cols: number; rows: number };
  upload: (tex: WebGLTexture, source: HTMLCanvasElement, mips?: boolean) => void;
  measure: () => void;
  /** Draw the letters again, once the site's own font has loaded. */
  retype: () => void;
  /** Use fewer characters. False when they can't get any bigger. */
  coarsen: () => boolean;
  paint: (set: (gl: WebGL2RenderingContext, u: Uniforms) => void, walker: Walker | null, dawn?: number) => void;
}

export function createGlyphs(canvas: HTMLCanvasElement, frag: string) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power' });
  if (!gl) return null;

  const world = program(gl, frag);
  const type = program(gl, TYPE_FRAG);
  gl.bindVertexArray(gl.createVertexArray());
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);

  const ink = texture(gl, gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR);
  const kind = texture(gl, gl.NEAREST, gl.NEAREST);
  const atlas = texture(gl, gl.NEAREST, gl.NEAREST);
  const walkerTex = texture(gl, gl.LINEAR, gl.LINEAR);
  const target = gl.createFramebuffer();
  const grid = { width: 0, height: 0, dpr: 1, cw: 1, ch: 1, cols: 1, rows: 1 };
  let coarser = 0;

  const upload = (tex: WebGLTexture, source: HTMLCanvasElement, mips = false) => {
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    if (mips) gl.generateMipmap(gl.TEXTURE_2D);
  };

  const measure = () => {
    const width = canvas.clientWidth || innerWidth;
    const height = canvas.clientHeight || innerHeight;
    const dpr = Math.min(devicePixelRatio || 1, MAX_DPR[coarser]);
    const px = (width < 640 ? CHAR_PX.phone : CHAR_PX.desk) * 1.22 ** coarser;
    const ch = Math.max(6, Math.round(px * dpr));
    const cw = Math.max(4, Math.round(ch * 0.58));
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    const cols = Math.ceil(canvas.width / cw);
    const rows = Math.ceil(canvas.height / ch);
    for (const [tex, i] of [[ink, 0], [kind, 1]] as const) {
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, cols, rows, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, target);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, tex, 0);
    }
    upload(atlas, drawAtlas(cw, ch));
    Object.assign(grid, { width, height, dpr, cw, ch, cols, rows });
  };

  const glyphs: Glyphs = {
    grid,
    upload,
    measure,
    retype: () => {
      upload(walkerTex, drawWalker());
      measure();
    },
    coarsen: () => {
      if (coarser >= MAX_DPR.length - 1) return false;
      coarser++;
      measure();
      return true;
    },
    paint: (set, walker, dawn = 0) => {
      const { cols, rows, cw, ch } = grid;
      gl.bindFramebuffer(gl.FRAMEBUFFER, target);
      gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
      gl.viewport(0, 0, cols, rows);
      gl.useProgram(world.prog);
      gl.uniform2f(world.uniforms.uGrid, cols, rows);
      set(gl, world.uniforms);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      gl.bindTexture(gl.TEXTURE_2D, ink);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.useProgram(type.prog);
      const t = type.uniforms;
      [ink, kind, atlas, walkerTex].forEach((tex, i) => {
        gl.activeTexture(gl.TEXTURE0 + i);
        gl.bindTexture(gl.TEXTURE_2D, tex);
      });
      gl.uniform1i(t.uInk, 0);
      gl.uniform1i(t.uKind, 1);
      gl.uniform1i(t.uAtlas, 2);
      gl.uniform1i(t.uWalker, 3);
      gl.uniform2f(t.uCell, cw, ch);
      gl.uniform2f(t.uGrid, cols, rows);
      const size = walker?.size ?? 1;
      gl.uniform4f(t.uAt, walker?.x ?? -9, walker?.y ?? -9, size, size);
      gl.uniform1f(t.uAtShown, walker?.shown ?? 0);
      gl.uniform1f(t.uDawn, dawn);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.activeTexture(gl.TEXTURE0);
    },
  };
  glyphs.retype();
  return { ...glyphs, gl, texture: (min: number, mag: number) => texture(gl, min, mag) };
}
