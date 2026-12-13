import { useSyncExternalStore } from 'react';
import { localToday } from '@/lib/dates';

const subscribe = () => () => undefined;

/**
 * The user's local day (`YYYY-MM-DD`), or null while the page is being
 * pre-rendered on the server, where the user's clock and time zone are unknown.
 */
export function useLocalToday(): string | null {
  return useSyncExternalStore(
    subscribe,
    () => localToday(),
    () => null,
  );
}
