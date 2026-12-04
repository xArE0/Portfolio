export const meteorRequests = new EventTarget();

/** Fire a few shooting stars from anywhere in the app. */
export function launchMeteors(count = 1) {
  meteorRequests.dispatchEvent(new CustomEvent('launch', { detail: count }));
}
