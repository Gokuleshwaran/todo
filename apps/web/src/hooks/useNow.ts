import { useSyncExternalStore } from 'react';

// One shared clock for every component that shows a running time.
const listeners = new Set<() => void>();
let current = 0;
let timer: ReturnType<typeof setInterval> | null = null;

function subscribe(onTick: () => void): () => void {
  listeners.add(onTick);
  if (timer === null) {
    // Catch up after a time without anything on screen that needed the clock.
    current = Date.now();
    timer = setInterval(() => {
      current = Date.now();
      for (const listener of listeners) listener();
    }, 1000);
  }
  return () => {
    listeners.delete(onTick);
    if (listeners.size === 0 && timer !== null) {
      clearInterval(timer);
      timer = null;
    }
  };
}

function snapshot(): number {
  // The value only changes on a tick (or when the clock starts), as useSyncExternalStore requires.
  if (current === 0) current = Date.now();
  return current;
}

/**
 * The current time in milliseconds, updated every second. It is 0 while the
 * page is pre-rendered on the server, where there is no clock to show.
 */
export function useNow(): number {
  return useSyncExternalStore(subscribe, snapshot, () => 0);
}
