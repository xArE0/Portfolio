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

/** Blocky digits, so a number stays readable at a few characters tall. */
const DIGITS: Record<string, string[]> = {
  '0': ['###', '# #', '# #', '# #', '###'],
  '1': [' # ', '## ', ' # ', ' # ', '###'],
  '2': ['###', '  #', '###', '#  ', '###'],
  '3': ['###', '  #', '###', '  #', '###'],
  '4': ['# #', '# #', '###', '  #', '  #'],
  '5': ['###', '#  ', '###', '  #', '###'],
  '6': ['###', '#  ', '###', '# #', '###'],
  '7': ['###', '  #', '  #', '  #', '  #'],
  '8': ['###', '# #', '###', '# #', '###'],
  '9': ['###', '# #', '###', '  #', '###'],
  '.': [' ', ' ', ' ', ' ', '#'],
};
/** The marker row holds 32 by 5 blocks. */
const BLOCK_W = LABEL_W / 32;
const BLOCK_H = 25;

/** Blocks across that the marker takes up. */
export const markerWidth = (text: string) =>
  [...text].reduce((sum, c) => sum + (DIGITS[c] ? DIGITS[c][0].length + 1 : 0), -1);

function carve(ctx: CanvasRenderingContext2D, text: string, top: number) {
  let left = 0;
  for (const char of text) {
    const rows = DIGITS[char];
    if (!rows) continue;
    rows.forEach((row, y) => [...row].forEach((cell, x) => {
      if (cell === '#') ctx.fillRect((left + x) * BLOCK_W, top + y * BLOCK_H, BLOCK_W, BLOCK_H);
    }));
    left += rows[0].length + 1;
  }
}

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
  carve(ctx, marker, ROWS.marker[0]);
  return canvas;
}
