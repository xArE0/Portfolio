import { useSyncExternalStore } from 'react';

/* One shared ticking clock (per minute is plenty for a wall clock). */
let now = Date.now();
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setInterval> | undefined;

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (!timer) {
    timer = setInterval(() => {
      now = Date.now();
      listeners.forEach(l => l());
    }, 15_000);
  }
  return () => {
    listeners.delete(listener);
    if (!listeners.size && timer) {
      clearInterval(timer);
      timer = undefined;
    }
  };
}

export const useNow = () => useSyncExternalStore(subscribe, () => now);

const TZ = 'Asia/Kathmandu';

export function kathmanduClock(at: number) {
  const date = new Date(at);
  const time = new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hour12: false }).format(date);
  const hour = Number(new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hour: 'numeric', hour12: false }).format(date)) % 24;
  return { time, hour, status: statusFor(hour) };
}

function statusFor(hour: number) {
  if (hour < 6) return 'probably asleep — or chasing one last bug';
  if (hour < 10) return 'coffee, then commits';
  if (hour < 18) return 'heads-down, building';
  if (hour < 22) return 'side-project hours';
  return 'winding down, one more push';
}
