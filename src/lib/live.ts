import { useEffect, useState } from 'react';
import { CONTACT } from './contact';

// ---------------------------------------------------------------- GitHub

export interface Activity {
  id: string;
  repo: string;
  url: string;
  action: string;
  detail?: string;
  time: string;
}

interface GitHubEvent {
  id: string;
  type: string;
  repo: { name: string };
  created_at: string;
  payload: {
    ref?: string | null;
    ref_type?: string;
    size?: number;
    commits?: { message: string }[];
    action?: string;
    number?: number;
    pull_request?: { merged?: boolean; title?: string };
    issue?: { number?: number; title?: string };
    release?: { tag_name?: string };
  };
}

const GITHUB_USER = CONTACT.github.split('/').filter(Boolean).pop() ?? '';
const CACHE_KEY = 'portfolio.github-events';
const CACHE_MS = 10 * 60 * 1000;

export const timeAgo = (iso: string) => {
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return 'just now';
  const units: [number, string][] = [[60, 'm'], [3600, 'h'], [86400, 'd'], [604800, 'w']];
  let label = `${Math.floor(s / 60)}m`;
  for (const [size, suffix] of units) if (s >= size) label = `${Math.floor(s / size)}${suffix}`;
  return `${label} ago`;
};

const describe = (e: GitHubEvent): Pick<Activity, 'action' | 'detail'> | null => {
  const p = e.payload;
  const branch = p.ref?.replace('refs/heads/', '');
  switch (e.type) {
    case 'PushEvent': {
      const count = p.size ?? p.commits?.length;
      return {
        action: count ? `Pushed ${count} commit${count === 1 ? '' : 's'}${branch ? ` to ${branch}` : ''}` : `Pushed${branch ? ` to ${branch}` : ''}`,
        detail: p.commits?.[p.commits.length - 1]?.message.split('\n')[0],
      };
    }
    case 'CreateEvent':
      return { action: p.ref_type === 'repository' ? 'Created repository' : `Created ${p.ref_type} ${p.ref ?? ''}`.trim() };
    case 'DeleteEvent':
      return { action: `Deleted ${p.ref_type} ${p.ref ?? ''}`.trim() };
    case 'PullRequestEvent':
      return {
        action: `${p.action === 'merged' || (p.action === 'closed' && p.pull_request?.merged) ? 'Merged' : p.action === 'opened' ? 'Opened' : p.action === 'closed' ? 'Closed' : 'Updated'} PR #${p.number}`,
        detail: p.pull_request?.title,
      };
    case 'IssuesEvent':
      return { action: `${p.action === 'opened' ? 'Opened' : p.action === 'closed' ? 'Closed' : 'Updated'} issue #${p.issue?.number}`, detail: p.issue?.title };
    case 'ReleaseEvent':
      return { action: `Released ${p.release?.tag_name ?? ''}`.trim() };
    case 'WatchEvent':
      return { action: 'Starred' };
    case 'ForkEvent':
      return { action: 'Forked' };
    case 'PublicEvent':
      return { action: 'Open-sourced' };
    default:
      return null;
  }
};

const toActivity = (events: GitHubEvent[]): Activity[] =>
  events.flatMap(e => {
    const d = describe(e);
    if (!d) return [];
    const [owner, name] = e.repo.name.split('/');
    return [{
      id: e.id,
      repo: owner === GITHUB_USER ? name : e.repo.name,
      url: `https://github.com/${e.repo.name}`,
      time: e.created_at,
      ...d,
    }];
  });

let githubPromise: Promise<Activity[]> | null = null;

/** Recent public GitHub activity, cached for the session so the 60 req/h anonymous limit is never a problem. */
export function fetchGitHubActivity(): Promise<Activity[]> {
  if (githubPromise) return githubPromise;
  githubPromise = (async () => {
    try {
      const cached = JSON.parse(sessionStorage.getItem(CACHE_KEY) ?? 'null') as { at: number; events: GitHubEvent[] } | null;
      if (cached && Date.now() - cached.at < CACHE_MS) return toActivity(cached.events);
    } catch {
      /* storage unavailable */
    }
    const res = await fetch(`https://api.github.com/users/${GITHUB_USER}/events/public?per_page=30`);
    if (!res.ok) throw new Error(`GitHub ${res.status}`);
    const events = (await res.json()) as GitHubEvent[];
    try {
      sessionStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), events }));
    } catch {
      /* storage unavailable */
    }
    return toActivity(events);
  })();
  githubPromise.catch(() => (githubPromise = null));
  return githubPromise;
}

// ---------------------------------------------------------------- Weather

export type WeatherKind = 'clear' | 'partly' | 'cloudy' | 'fog' | 'drizzle' | 'rain' | 'snow' | 'storm';

export interface Weather {
  temp: number;
  feels: number;
  kind: WeatherKind;
  label: string;
  isDay: boolean;
}

// Kathmandu
const LAT = 27.7172;
const LON = 85.324;
export const HOME_TIMEZONE = 'Asia/Kathmandu';

const WMO: [number[], WeatherKind, string][] = [
  [[0], 'clear', 'Clear'],
  [[1, 2], 'partly', 'Partly cloudy'],
  [[3], 'cloudy', 'Overcast'],
  [[45, 48], 'fog', 'Fog'],
  [[51, 53, 55, 56, 57], 'drizzle', 'Drizzle'],
  [[61, 63, 65, 66, 67, 80, 81, 82], 'rain', 'Rain'],
  [[71, 73, 75, 77, 85, 86], 'snow', 'Snow'],
  [[95, 96, 99], 'storm', 'Thunderstorm'],
];

let weatherPromise: Promise<Weather> | null = null;

export function fetchWeather(): Promise<Weather> {
  if (weatherPromise) return weatherPromise;
  weatherPromise = (async () => {
    const res = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${LAT}&longitude=${LON}&current=temperature_2m,apparent_temperature,weather_code,is_day&timezone=${encodeURIComponent(HOME_TIMEZONE)}`,
    );
    if (!res.ok) throw new Error(`Weather ${res.status}`);
    const { current } = (await res.json()) as { current: { temperature_2m: number; apparent_temperature: number; weather_code: number; is_day: number } };
    const [, kind, label] = WMO.find(([codes]) => codes.includes(current.weather_code)) ?? [[], 'cloudy', 'Cloudy'];
    return { temp: Math.round(current.temperature_2m), feels: Math.round(current.apparent_temperature), kind, label, isDay: current.is_day === 1 };
  })();
  weatherPromise.catch(() => (weatherPromise = null));
  return weatherPromise;
}

// ---------------------------------------------------------------- hooks

export type Remote<T> = { status: 'loading' } | { status: 'ready'; data: T } | { status: 'error' };

export function useRemote<T>(load: () => Promise<T>, enabled = true): Remote<T> {
  const [state, setState] = useState<Remote<T>>({ status: 'loading' });
  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    load().then(
      data => alive && setState({ status: 'ready', data }),
      () => alive && setState({ status: 'error' }),
    );
    return () => {
      alive = false;
    };
  }, [load, enabled]);
  return state;
}

/** Re-renders every `ms` so relative times and clocks stay fresh. */
export function useNow(ms = 1000) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), ms);
    return () => clearInterval(t);
  }, [ms]);
  return now;
}

export const homeTime = (now: Date) => now.toLocaleTimeString([], { timeZone: HOME_TIMEZONE, hour: 'numeric', minute: '2-digit' });
