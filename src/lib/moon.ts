/** Moon phase from a known new moon (2000-01-06 18:14 UTC) and the mean synodic month. */
const SYNODIC = 29.530588853;
const KNOWN_NEW = Date.UTC(2000, 0, 6, 18, 14);

export interface MoonPhase {
  /** 0 = new, 0.25 = first quarter, 0.5 = full, 0.75 = last quarter. */
  phase: number;
  illumination: number;
  name: string;
}

export function moonPhase(at: number): MoonPhase {
  const days = (at - KNOWN_NEW) / 86_400_000;
  const phase = (((days / SYNODIC) % 1) + 1) % 1;
  const illumination = (1 - Math.cos(2 * Math.PI * phase)) / 2;
  return { phase, illumination, name: phaseName(phase) };
}

function phaseName(p: number) {
  if (p < 0.03 || p > 0.97) return 'New moon';
  if (p < 0.22) return 'Waxing crescent';
  if (p < 0.28) return 'First quarter';
  if (p < 0.47) return 'Waxing gibbous';
  if (p < 0.53) return 'Full moon';
  if (p < 0.72) return 'Waning gibbous';
  if (p < 0.78) return 'Last quarter';
  return 'Waning crescent';
}

/** SVG path for the lit part of a moon of radius r centred on the origin. */
export function litPath(phase: number, r: number) {
  const tx = Math.abs(Math.cos(2 * Math.PI * phase)) * r;
  const waxing = phase < 0.5;
  const outerSweep = waxing ? 1 : 0;
  const crescent = phase < 0.25 || phase > 0.75;
  const innerSweep = waxing ? (crescent ? 0 : 1) : crescent ? 1 : 0;
  return `M0 ${-r} A${r} ${r} 0 0 ${outerSweep} 0 ${r} A${tx.toFixed(2)} ${r} 0 0 ${innerSweep} 0 ${-r}Z`;
}
