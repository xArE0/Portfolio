import { useMemo, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { GithubIcon } from './BrandIcons';
import { loadProjects, realUrl, type ProjectItem } from '../contentLoader';
import { buildChart } from '../lib/constellation';
import { seeded } from '../lib/random';
import { SectionHeading } from './SectionHeading';

type Focus = { kind: 'project' | 'tech'; id: string } | null;

export function Work() {
  const projects = useMemo(() => loadProjects(), []);
  const chart = useMemo(() => buildChart(projects), [projects]);
  const dust = useMemo(() => {
    const rand = seeded(42);
    return Array.from({ length: 90 }, () => ({ x: rand() * chart.width, y: rand() * chart.height, r: 0.4 + rand() * 0.9, o: 0.1 + rand() * 0.35 }));
  }, [chart]);

  const [selected, setSelected] = useState(projects[0]?.id ?? '');
  const [hover, setHover] = useState<Focus>(null);
  const focus = useMemo<Focus>(() => hover ?? (selected ? { kind: 'project', id: selected } : null), [hover, selected]);

  const lit = useMemo(() => {
    const set = new Set<string>();
    if (!focus) return set;
    set.add(focus.id);
    for (const e of chart.edges) {
      if (focus.kind === 'project' && e.project === focus.id) set.add(e.tech);
      if (focus.kind === 'tech' && e.tech === focus.id) set.add(e.project);
    }
    return set;
  }, [focus, chart]);

  const edgeLit = (project: string, tech: string) =>
    focus ? (focus.kind === 'project' ? project === focus.id : tech === focus.id) : false;

  const usage = useMemo(() => {
    const m = new Map<string, number>();
    for (const e of chart.edges) m.set(e.tech, (m.get(e.tech) ?? 0) + 1);
    return m;
  }, [chart]);

  if (!projects.length) return null;

  return (
    <section id="work" className="scroll-mt-20 px-5 py-28 sm:px-8 sm:py-36">
      <div className="mx-auto max-w-6xl">
        <SectionHeading index="01" kicker="Selected work" title="The constellation" />
        <p className="-mt-8 mb-12 max-w-xl text-paper/60 sm:-mt-10">
          Every bright star is a project; the small ones are the tools it was built with.
          Shared tools link the projects together — hover around and see what connects.
        </p>

        <div className="grid gap-10 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)] lg:gap-14">
          <figure className="relative self-start overflow-hidden rounded-3xl border border-white/[0.07] bg-gradient-to-b from-white/[0.035] to-transparent">
            <svg
              viewBox={`0 0 ${chart.width} ${chart.height}`}
              className="block h-auto w-full"
              role="group"
              aria-label="Star chart of projects and the technologies they use"
              onMouseLeave={() => setHover(null)}
            >
              <defs>
                <radialGradient id="star-glow">
                  <stop offset="0%" stopColor="#f6c97a" stopOpacity="0.55" />
                  <stop offset="100%" stopColor="#f6c97a" stopOpacity="0" />
                </radialGradient>
              </defs>
              {dust.map((d, i) => (
                <circle key={i} cx={d.x} cy={d.y} r={d.r} fill="#dfe3ff" opacity={d.o} />
              ))}

              {chart.edges.map(e => {
                const a = chart.nodes.find(n => n.id === e.project)!;
                const b = chart.nodes.find(n => n.id === e.tech)!;
                const on = edgeLit(e.project, e.tech);
                return (
                  <line
                    key={`${e.project}-${e.tech}`}
                    x1={a.x}
                    y1={a.y}
                    x2={b.x}
                    y2={b.y}
                    stroke={on ? '#f6c97a' : '#c9cff5'}
                    strokeOpacity={on ? 0.75 : 0.2}
                    strokeWidth={on ? 1.4 : 1}
                    strokeDasharray={on ? undefined : '3 4'}
                    className="transition-[stroke-opacity,stroke] duration-300"
                  />
                );
              })}

              {chart.nodes.map(n => {
                const isLit = lit.has(n.id);
                const dim = focus && !isLit;
                if (n.kind === 'tech') {
                  const shared = (usage.get(n.id) ?? 0) > 1;
                  return (
                    <g
                      key={n.id}
                      transform={`translate(${n.x} ${n.y})`}
                      className="cursor-default transition-opacity duration-300"
                      opacity={dim ? 0.5 : 1}
                      onMouseEnter={() => setHover({ kind: 'tech', id: n.id })}
                    >
                      <circle r="14" fill="transparent" />
                      <circle r={shared ? 3.4 : 2.4} fill={isLit ? '#f6c97a' : '#dfe3ff'} />
                      <text y="-12" textAnchor="middle" className="fill-paper/75 font-mono text-[18px] sm:text-[14px]">
                        {n.label}
                      </text>
                    </g>
                  );
                }
                const active = n.id === selected;
                return (
                  <g
                    key={n.id}
                    transform={`translate(${n.x} ${n.y})`}
                    className="cursor-pointer outline-none transition-opacity duration-300 [&:focus-visible_.ring]:opacity-100"
                    opacity={dim ? 0.45 : 1}
                    role="button"
                    tabIndex={0}
                    aria-pressed={active}
                    aria-label={`Show ${n.label}`}
                    onMouseEnter={() => setHover({ kind: 'project', id: n.id })}
                    onFocus={() => setHover({ kind: 'project', id: n.id })}
                    onBlur={() => setHover(null)}
                    onClick={() => setSelected(n.id)}
                    onKeyDown={e => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelected(n.id);
                      }
                    }}
                  >
                    <circle r="46" fill="url(#star-glow)" opacity={isLit ? 1 : 0.5} className="transition-opacity duration-300" />
                    <circle className="ring opacity-0" r="20" fill="none" stroke="#f6c97a" strokeWidth="1.5" />
                    <path d="M0 -15 L3 -3 L15 0 L3 3 L0 15 L-3 3 L-15 0 L-3 -3 Z" fill="#fff6e3" className={active ? 'star-pulse' : ''} />
                    <text y="40" textAnchor="middle" className="fill-paper font-display text-[30px] italic sm:text-[26px]">
                      {n.label}
                    </text>
                  </g>
                );
              })}
            </svg>
            <figcaption className="pointer-events-none absolute bottom-3 left-4 font-mono text-[10px] uppercase tracking-widest text-muted/70">
              {hover?.kind === 'tech'
                ? `${chart.nodes.find(n => n.id === hover.id)?.label} · used in ${usage.get(hover.id)} project${usage.get(hover.id) === 1 ? '' : 's'}`
                : `${projects.length} projects · ${chart.nodes.length - projects.length} tools`}
            </figcaption>
          </figure>

          <ol className="flex flex-col gap-3">
            {projects.map((p, i) => (
              <ProjectCard
                key={p.id}
                project={p}
                index={i}
                open={p.id === selected}
                onSelect={() => setSelected(p.id)}
                onHover={on => setHover(on ? { kind: 'project', id: p.id } : null)}
              />
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

interface ProjectCardProps {
  project: ProjectItem;
  index: number;
  open: boolean;
  onSelect: () => void;
  onHover: (on: boolean) => void;
}

function ProjectCard({ project, index, open, onSelect, onHover }: ProjectCardProps) {
  const { meta } = project;
  const github = realUrl(meta.githubUrl);
  const live = realUrl(meta.liveUrl);
  const cover = project.mediaFiles.find(m => m.type === 'image');
  const panelId = `project-${project.id}`;

  return (
    <li
      onMouseEnter={() => onHover(true)}
      onMouseLeave={() => onHover(false)}
      className={`rounded-2xl border transition-colors duration-300 ${
        open ? 'border-star/30 bg-white/[0.045]' : 'border-white/[0.06] hover:border-white/15'
      }`}
    >
      <button
        type="button"
        onClick={onSelect}
        aria-expanded={open}
        aria-controls={panelId}
        className="flex w-full items-baseline gap-4 px-5 py-4 text-left"
      >
        <span className="font-mono text-xs text-star">{String(index + 1).padStart(2, '0')}</span>
        <span className="font-display text-2xl text-paper sm:text-[1.7rem]">{meta.title ?? meta.name}</span>
      </button>
      <div id={panelId} className={`grid transition-[grid-template-rows] duration-500 ease-out ${open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}>
        <div className="overflow-hidden">
          <div className="space-y-4 px-5 pb-5 sm:pl-12">
            {cover && <img src={cover.path} alt="" loading="lazy" className="aspect-video w-full rounded-xl object-cover" />}
            <p className="text-[15px] leading-relaxed text-paper/70">{meta.description}</p>
            {!!meta.technologies?.length && (
              <ul className="flex flex-wrap gap-1.5" aria-label="Built with">
                {meta.technologies.map(t => (
                  <li key={t} className="rounded-full border border-white/10 px-2.5 py-0.5 font-mono text-[11px] text-paper/70">
                    {t}
                  </li>
                ))}
              </ul>
            )}
            {(github || live) && (
              <div className="flex gap-5 pt-1 text-sm">
                {live && (
                  <a href={live} target="_blank" rel="noreferrer" tabIndex={open ? 0 : -1} className="inline-flex items-center gap-1 text-star hover:underline">
                    Visit <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                )}
                {github && (
                  <a href={github} target="_blank" rel="noreferrer" tabIndex={open ? 0 : -1} className="inline-flex items-center gap-1.5 text-paper/70 hover:text-paper">
                    <GithubIcon className="h-3.5 w-3.5" /> Source
                  </a>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </li>
  );
}
