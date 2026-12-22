/** The sliding game, without any drawing. X runs across the slope, -1 to 1; z runs down it. */

export const PINE = 1, ROCK = 2, YAK = 3, HUT = 4, LAMP = 5, GATE = 6;
export type Kind = 1 | 2 | 3 | 4 | 5 | 6;

export interface Thing {
  x: number;
  z: number;
  kind: Kind;
  /** 0 to 1, so no two look alike. */
  seed: number;
  gone?: boolean;
}

/** How far down home is, in metres. */
export const LENGTH = 900;
const HEARTS = 3;
const REACH = 0.1;
const HALF_WIDTH: Record<Kind, number> = { [PINE]: 0.15, [ROCK]: 0.22, [YAK]: 0.28, [HUT]: 0.3, [LAMP]: 0.2, [GATE]: 0 };

/** The way down goes back through the night: summit, camp, storm, town. */
export const PLACES = [
  { from: 0, name: 'The summit' },
  { from: 0.18, name: 'High camp' },
  { from: 0.46, name: 'The storm' },
  { from: 0.76, name: 'The hillside town' },
] as const;

export interface Run {
  things: Thing[];
  z: number;
  x: number;
  /** Speed across the slope, and down it. */
  vx: number;
  speed: number;
  hearts: number;
  lamps: number;
  /** Seconds left in which nothing can hurt. */
  safe: number;
  /** The last thing hit. */
  hit: Kind | 0;
  state: 'ready' | 'sliding' | 'over' | 'home';
}

export type Steer = { turn: number } | { to: number };

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** Lay out the slope. Every row leaves a gap that can be reached from the last one. */
export function layOut(random: () => number = Math.random): Thing[] {
  const things: Thing[] = PLACES.slice(1).map(p => ({ x: 0, z: p.from * LENGTH, kind: GATE, seed: random() }));
  things.push({ x: 0, z: LENGTH, kind: GATE, seed: 0.5 });
  let way = 0;
  for (let z = 26; z < LENGTH - 24; ) {
    const down = z / LENGTH;
    const gap = 0.42 - 0.08 * down;
    const next = clamp(way + (random() * 2 - 1) * 1.0, -0.72, 0.72);
    const spots = [-1, -0.6, -0.2, 0.2, 0.6, 1]
      .map(x => x + (random() - 0.5) * 0.16)
      .sort(() => random() - 0.5);
    let left = 1 + (random() < 0.45 + down ? 1 : 0) + (random() < down * 0.9 ? 1 : 0);
    const placed: number[] = [];
    for (const x of spots) {
      if (!left) break;
      const roll = random();
      const kind: Kind = down < 0.3 ? (roll < 0.75 ? ROCK : YAK)
        : down < 0.74 ? (roll < 0.62 ? PINE : roll < 0.84 ? ROCK : YAK)
          : roll < 0.42 ? PINE : roll < 0.74 ? HUT : YAK;
      if (Math.abs(x - next) < gap + HALF_WIDTH[kind] || placed.some(p => Math.abs(p - x) < 0.5)) continue;
      placed.push(x);
      things.push({ x, z: z + (random() - 0.5) * 2, kind, seed: random() });
      left--;
    }
    // lamps show the way through
    if (random() < 0.5) {
      const count = 1 + Math.floor(random() * 3);
      for (let i = 0; i < count; i++) things.push({ x: next, z: z + (i - count / 2) * 2.4 + 1.2, kind: LAMP, seed: random() });
    }
    way = next;
    z += 13.5 - 2 * down + random() * 3;
  }
  return things.sort((a, b) => a.z - b.z);
}

export const newRun = (random?: () => number): Run => ({
  things: layOut(random), z: 0, x: 0, vx: 0, speed: 0, hearts: HEARTS, lamps: 0, safe: 0, hit: 0, state: 'ready',
});

/** Slide on by dt seconds. Returns what was touched, if anything. */
export function slide(run: Run, dt: number, steer: Steer): Kind | 0 {
  if (run.state !== 'sliding') return 0;
  const down = run.z / LENGTH;
  const top = 8.5 + 6 * down;
  run.speed += (top - run.speed) * Math.min(1, dt * 1.1);
  const want = 'to' in steer ? clamp((steer.to - run.x) * 9, -2.6, 2.6) : steer.turn * 2.1;
  run.vx += (want - run.vx) * Math.min(1, dt * 11);
  run.x += run.vx * dt;
  if (Math.abs(run.x) > 1.12) {
    run.x = clamp(run.x, -1.12, 1.12);
    run.vx = 0;
  }
  const before = run.z;
  run.z += run.speed * dt;
  run.safe = Math.max(0, run.safe - dt);

  let touched: Kind | 0 = 0;
  for (const t of run.things) {
    if (t.gone || t.kind === GATE || t.z < before - 0.35 || t.z > run.z + 0.2) continue;
    if (Math.abs(t.x - run.x) > HALF_WIDTH[t.kind] + (t.kind === LAMP ? 0.12 : REACH)) continue;
    if (t.kind === LAMP) {
      t.gone = true;
      run.lamps++;
      touched ||= LAMP;
    } else if (run.safe <= 0) {
      run.hearts--;
      run.hit = touched = t.kind;
      run.safe = 1.6;
      run.speed *= 0.35;
      if (run.hearts <= 0) run.state = 'over';
    }
  }
  if (run.z >= LENGTH && run.state === 'sliding') run.state = 'home';
  return touched;
}

export const placeAt = (run: Run) => PLACES.reduce((name, p) => (run.z >= p.from * LENGTH ? p.name : name), PLACES[0].name as string);
