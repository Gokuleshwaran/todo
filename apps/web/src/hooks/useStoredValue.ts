import { useCallback, useSyncExternalStore } from 'react';

const listeners = new Set<() => void>();

function subscribe(onChange: () => void): () => void {
  listeners.add(onChange);
  // Other tabs.
  window.addEventListener('storage', onChange);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener('storage', onChange);
  };
}

function read(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    // Storage can be blocked; the setting then simply is not remembered.
    return null;
  }
}

/** Writes a stored value from outside a component; every useStoredValue of that key follows. */
export function setStoredValue(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // See read().
  }
  for (const listener of listeners) listener();
}

/**
 * A small setting remembered in this browser (localStorage). While the page
 * is pre-rendered on the server the fallback is used.
 */
export function useStoredValue(key: string, fallback: string): [string, (value: string) => void] {
  const value = useSyncExternalStore(
    subscribe,
    () => read(key) ?? fallback,
    () => fallback,
  );

  const setValue = useCallback((next: string) => setStoredValue(key, next), [key]);

  return [value, setValue];
}
