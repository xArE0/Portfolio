import type { ProjectItem } from '../contentLoader';
import { hash, seeded } from './random';

export interface StarNode {
  id: string;
  kind: 'project' | 'tech';
  label: string;
  x: number;
  y: number;
}

export interface Edge {
  project: string;
  tech: string;
}

export interface Chart {
  nodes: StarNode[];
  edges: Edge[];
  width: number;
  height: number;
}

const techId = (t: string) => `tech:${t.toLowerCase()}`;

/**
 * Lays projects and their technologies out as a star chart. Technologies
 * shared between projects become shared stars, so the lines show how the
 * work connects. A tiny deterministic force simulation does the placing.
 */
export function buildChart(projects: ProjectItem[], width = 1000, height = 640): Chart {
  const nodes: StarNode[] = [];
  const edges: Edge[] = [];
  const index = new Map<string, number>();
  const rand = seeded(hash(projects.map(p => p.id).join('|')) || 7);
  const cx = width / 2;
  const cy = height / 2;

  projects.forEach((p, i) => {
    const angle = (i / Math.max(projects.length, 1)) * Math.PI * 2 - Math.PI / 2;
    index.set(p.id, nodes.length);
    nodes.push({
      id: p.id,
      kind: 'project',
      label: p.meta.title ?? p.meta.name,
      x: cx + Math.cos(angle) * width * 0.22,
      y: cy + Math.sin(angle) * height * 0.22,
    });
  });

  projects.forEach(p => {
    const home = nodes[index.get(p.id)!];
    for (const tech of p.meta.technologies ?? []) {
      const id = techId(tech);
      if (!index.has(id)) {
        index.set(id, nodes.length);
        nodes.push({ id, kind: 'tech', label: tech, x: home.x + (rand() - 0.5) * 160, y: home.y + (rand() - 0.5) * 160 });
      }
      edges.push({ project: p.id, tech: id });
    }
  });

  const vx = new Float64Array(nodes.length);
  const vy = new Float64Array(nodes.length);
  const margin = 70;

  for (let step = 0; step < 400; step++) {
    const heat = 1 - step / 400;
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const dx = nodes[j].x - nodes[i].x;
        const dy = nodes[j].y - nodes[i].y;
        const d2 = Math.max(dx * dx + dy * dy, 25);
        const both = nodes[i].kind === 'project' && nodes[j].kind === 'project';
        const f = (both ? 26000 : 5200) / d2;
        const d = Math.sqrt(d2);
        vx[i] -= (dx / d) * f;
        vy[i] -= (dy / d) * f;
        vx[j] += (dx / d) * f;
        vy[j] += (dy / d) * f;
      }
    }
    for (const e of edges) {
      const a = index.get(e.project)!;
      const b = index.get(e.tech)!;
      const dx = nodes[b].x - nodes[a].x;
      const dy = nodes[b].y - nodes[a].y;
      const d = Math.sqrt(dx * dx + dy * dy) || 1;
      const f = (d - 120) * 0.02;
      vx[a] += (dx / d) * f * 0.4;
      vy[a] += (dy / d) * f * 0.4;
      vx[b] -= (dx / d) * f;
      vy[b] -= (dy / d) * f;
    }
    nodes.forEach((n, i) => {
      vx[i] += (cx - n.x) * 0.002;
      vy[i] += (cy - n.y) * 0.003;
      n.x = Math.min(width - margin, Math.max(margin, n.x + vx[i] * heat));
      n.y = Math.min(height - margin / 1.4, Math.max(margin / 1.4, n.y + vy[i] * heat));
      vx[i] *= 0.6;
      vy[i] *= 0.6;
    });
  }

  // Stretch the result so it fills the frame instead of huddling in one corner.
  const xs = nodes.map(n => n.x);
  const ys = nodes.map(n => n.y);
  const [minX, maxX, minY, maxY] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const padX = 90;
  const padTop = 50;
  const padBottom = 70;
  const sx = Math.min(3, (width - padX * 2) / Math.max(maxX - minX, 1));
  const sy = Math.min(3, (height - padTop - padBottom) / Math.max(maxY - minY, 1));
  const ox = (width - (maxX - minX) * sx) / 2;
  const oy = padTop + (height - padTop - padBottom - (maxY - minY) * sy) / 2;
  for (const n of nodes) {
    n.x = ox + (n.x - minX) * sx;
    n.y = oy + (n.y - minY) * sy;
  }

  return { nodes, edges, width, height };
}
