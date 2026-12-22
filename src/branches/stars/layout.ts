import { loadProjects } from '../../contentLoader';
import { STACK } from '../../story';

/** Other names the projects use for the same skill. */
const ALSO: Record<string, string[]> = {
  React: ['React.js'],
  'REST APIs': ['RESTful API', 'REST Framework'],
};

/** Shapes by number of stars, from -1 to 1 both ways. Lines join each star to the next. */
const SHAPES: Record<number, [number, number][]> = {
  1: [[0, 0]],
  2: [[-0.55, -0.5], [0.5, 0.55]],
  3: [[-0.8, 0.55], [0.05, -0.65], [0.75, 0.6]],
  4: [[-0.85, 0.35], [-0.25, -0.7], [0.25, 0.7], [0.82, -0.45]],
  5: [[-0.9, -0.5], [-0.5, 0.65], [0.05, -0.15], [0.5, 0.75], [0.88, -0.6]],
  6: [[-0.85, 0.75], [0.05, 0.95], [0.82, 0.55], [0.7, -0.6], [-0.05, -0.2], [-0.8, -0.75]],
};
const ring = (n: number) => Array.from({ length: n }, (_, i): [number, number] => [Math.cos((i / n) * 6.283) * 0.9, Math.sin((i / n) * 6.283) * 0.9]);

export interface Star {
  name: string;
  group: number;
  x: number;
  y: number;
  usedIn: string[];
}

export const GROUPS = STACK.map(g => g.area);

const usedIn = (skill: string) => {
  const names = [skill, ...(ALSO[skill] ?? [])];
  return loadProjects()
    .filter(p => p.meta.technologies?.some(t => names.includes(t)))
    .map(p => p.meta.title ?? p.meta.name);
};
const USED = new Map(STACK.flatMap(g => g.items.map(item => [item, usedIn(item)] as const)));

/** Middle and half size of each constellation, in shares of the half width and the height. */
const AREAS = {
  tall: [[0, 0.79, 0.62, 0.042], [0, 0.615, 0.7, 0.062], [0, 0.445, 0.7, 0.042], [0, 0.315, 0.55, 0.026]],
  wide: [[-0.5, 0.79, 0.29, 0.075], [0.42, 0.73, 0.34, 0.12], [-0.44, 0.47, 0.34, 0.085], [0.46, 0.42, 0.24, 0.055]],
};

/** Where every skill stands in the sky. */
export function placeStars(half: number, zoom: number, tall: boolean): Star[] {
  const areas = tall ? AREAS.tall : AREAS.wide;
  return STACK.flatMap((g, group) => {
    // a fifth area would sit between the others
    const [cx, cy, w, h] = areas[group] ?? [0, 0.55, 0.3, 0.05];
    const shape = SHAPES[g.items.length] ?? ring(g.items.length);
    return g.items.map((name, i) => ({
      name, group, x: (cx + shape[i][0] * w) * half, y: (cy + shape[i][1] * h) * zoom, usedIn: USED.get(name) ?? [],
    }));
  });
}
