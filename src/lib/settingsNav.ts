export type SettingsTab = 'system' | 'personalization' | 'sound' | 'secrets' | 'about';

const EVENT = 'portfolio:settings-tab';
let pending: SettingsTab | null = null;

/** Asks the Settings app to show `tab`; pair with `openApp('settings')`. */
export function showSettingsTab(tab: SettingsTab) {
  pending = tab;
  window.dispatchEvent(new Event(EVENT));
}

export function takePendingTab() {
  const tab = pending;
  pending = null;
  return tab;
}

export function onSettingsTab(handler: () => void) {
  window.addEventListener(EVENT, handler);
  return () => window.removeEventListener(EVENT, handler);
}
