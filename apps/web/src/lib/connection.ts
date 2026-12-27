/**
 * Whether the API could be reached on the last attempt. Set by the fetch
 * wrapper and by the banner's own checks; read by the banner.
 */
let reachable = true;
const listeners = new Set<() => void>();

export function setApiReachable(next: boolean): void {
  if (next === reachable) return;
  reachable = next;
  for (const listener of listeners) listener();
}

export function isApiReachable(): boolean {
  return reachable;
}

export function subscribeApiReachable(onChange: () => void): () => void {
  listeners.add(onChange);
  return () => {
    listeners.delete(onChange);
  };
}
