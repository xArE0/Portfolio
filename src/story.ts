import { loadAchievements, loadJobs, loadProjects, type AchievementItem, type ProjectItem } from './contentLoader';

/** The stops of the climb, in order. Ids are also the page anchors. */
export const STOPS = [
  { id: 'top', name: 'Valley' },
  { id: 'trail', name: 'Trail' },
  { id: 'chautara', name: 'Chautara' },
  { id: 'town', name: 'Town' },
  { id: 'storm', name: 'Storm' },
  { id: 'camp', name: 'Camp' },
  { id: 'summit', name: 'Summit' },
  { id: 'tree', name: 'Tree' },
] as const;

export type StopId = (typeof STOPS)[number]['id'];

/** Items with a fixed place in the story. Anything else is placed by the rules below. */
const PLACES: Record<string, StopId> = {
  iSprout: 'town',
  TechSprint_Hackathon: 'storm',
  'ludo-arena': 'camp',
  bagchal: 'camp',
  'portfolio-os': 'camp',
};

export const yearOf = (item: AchievementItem) => item.meta.date?.slice(0, 4);

function achievementStop(item: AchievementItem): StopId {
  const fixed = PLACES[item.id];
  if (fixed) return fixed;
  const year = Number(yearOf(item) ?? 9999);
  if (year <= 2024) return 'trail';
  return year === 2025 ? 'chautara' : 'camp';
}

const projectStop = (item: ProjectItem): StopId => PLACES[item.id] ?? 'town';

export const achievementsAt = (stop: StopId) => loadAchievements().filter(a => achievementStop(a) === stop);
export const projectsAt = (stop: StopId) => loadProjects().filter(p => projectStop(p) === stop);

/** Years that a stop covers, for the timeline. */
export function yearsAt(stop: StopId) {
  const years = [...new Set(achievementsAt(stop).map(yearOf))].filter((y): y is string => !!y).sort();
  if (stop === 'camp' && loadJobs().some(j => j.meta.start && !j.meta.end)) years.push('now');
  return years.length > 1 ? `${years[0]}–${years[years.length - 1]}` : years[0];
}

/** The number carved on the trail stone: a GPA found in an award title. */
export const stoneMark = () =>
  achievementsAt('trail').map(a => /\b\d\.\d\d\b/.exec(a.meta.title)?.[0]).find(Boolean) ?? '';

export const STACK = [
  { area: 'Frontend', items: ['React', 'TypeScript', 'Tailwind CSS'] },
  { area: 'Backend', items: ['Python', 'Django', 'FastAPI', 'PHP', 'Laravel', 'REST APIs'] },
  { area: 'Data', items: ['PostgreSQL', 'MySQL', 'MongoDB', 'Machine learning'] },
  { area: 'Also', items: ['Android apps', 'Docker'] },
];
