/** The trail the @ walks. x runs along the climb, 1 unit = one screen height. */

export const STOP_X = [0, 2.4, 4.4, 6.6, 9.2, 11.5, 14] as const;
export const SUMMIT_X = STOP_X[STOP_X.length - 1];

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
export const smoothstep = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/** Must match ground() in shaders.ts, or the @ floats. */
export function groundHeight(x: number) {
  return (
    0.15 * x -
    0.16 * x * Math.exp(-0.8 * x * x) +
    0.045 * Math.sin(x * 1.7 + 0.5) +
    0.014 * Math.sin(x * 4.3 + 1) +
    0.42 * smoothstep(12.2, 14, x) -
    1.1 * Math.max(0, x - 14.1)
  );
}

export function trailX(progress: number) {
  const p = Math.min(STOP_X.length - 1, Math.max(0, progress));
  const i = Math.min(STOP_X.length - 2, Math.floor(p));
  return STOP_X[i] + (STOP_X[i + 1] - STOP_X[i]) * (p - i);
}

/** How far a stop drifts while its text is on screen, in stops. */
const DRIFT = 0.06;

export interface Span {
  top: number;
  bottom: number;
}

/**
 * Turn a scroll position into progress along the climb. The walk happens in
 * the gaps between sections; while a section is being read the camera only drifts.
 */
export function progressAt(scrollY: number, viewport: number, spans: Span[]) {
  const last = spans.length - 1;
  for (let i = 0; i <= last; i++) {
    const enter = i === 0 ? 0 : spans[i].top - viewport * 0.55;
    const leave = i === last ? Infinity : Math.max(enter + 1, spans[i].bottom - viewport * 0.6);
    const lo = i === 0 ? 0 : i - DRIFT;
    const hi = i === last ? last : i + DRIFT;
    if (scrollY < enter) {
      const prevLeave = Math.max(0, spans[i - 1].bottom - viewport * 0.6);
      const t = clamp01((scrollY - prevLeave) / Math.max(1, enter - prevLeave));
      return i - 1 + DRIFT + (1 - 2 * DRIFT) * t;
    }
    if (scrollY <= leave) {
      const end = i === last ? spans[i].bottom - viewport : leave;
      return lo + (hi - lo) * clamp01((scrollY - enter) / Math.max(1, end - enter));
    }
  }
  return last;
}
