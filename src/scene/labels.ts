/** Words that are drawn as light in the scene, kept in one small mask texture. */
export const LABEL_W = 1024;
export const LABEL_H = 512;

/** Rows of the mask: [top, height] in pixels. Must match label() calls in shaders.ts. */
const ROWS = {
  oneLine: [0, 128],
  first: [128, 128],
  second: [256, 128],
  marker: [384, 128],
} as const;

function fit(ctx: CanvasRenderingContext2D, text: string, [top, height]: readonly [number, number], spacing: string) {
  if (!text) return;
  ctx.save();
  ctx.font = '800 100px "Geist Mono", ui-monospace, Menlo, Consolas, monospace';
  ctx.letterSpacing = spacing;
  const m = ctx.measureText(text);
  const w = m.actualBoundingBoxLeft + m.actualBoundingBoxRight;
  const h = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
  ctx.translate(LABEL_W / 2, top + height / 2);
  ctx.scale((LABEL_W - 8) / w, (height - 8) / h);
  ctx.fillText(text, -w / 2 + m.actualBoundingBoxLeft, h / 2 - m.actualBoundingBoxDescent);
  ctx.restore();
}

export function drawLabels(name: string, marker: string) {
  const canvas = document.createElement('canvas');
  canvas.width = LABEL_W;
  canvas.height = LABEL_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, LABEL_W, LABEL_H);
  ctx.fillStyle = '#fff';
  const [first, ...rest] = name.toUpperCase().split(' ');
  fit(ctx, name.toUpperCase(), ROWS.oneLine, '0px');
  fit(ctx, first, ROWS.first, '0px');
  fit(ctx, rest.join(' ') || first, ROWS.second, '0px');
  fit(ctx, marker, ROWS.marker, '0px');
  return canvas;
}
