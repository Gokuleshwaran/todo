import { useSyncExternalStore } from 'react';
import { localToday, msUntilTomorrow } from '@/lib/dates';

/**
 * Tells React to look at the date again just after midnight, and whenever the
 * tab becomes visible (a sleeping computer does not run timers on time).
 */
function subscribe(onChange: () => void): () => void {
  let timer: ReturnType<typeof setTimeout>;
  const schedule = () => {
    timer = setTimeout(() => {
      onChange();
      schedule();
    }, msUntilTomorrow());
  };
  schedule();

  const onVisible = () => {
    if (document.visibilityState === 'visible') onChange();
  };
  document.addEventListener('visibilitychange', onVisible);

  return () => {
    clearTimeout(timer);
    document.removeEventListener('visibilitychange', onVisible);
  };
}

/**
 * The user's local day (`YYYY-MM-DD`), or null while the page is being
 * pre-rendered on the server, where the user's clock and time zone are unknown.
 * It changes at midnight, so views, counts and the overdue badge follow the date.
 */
export function useLocalToday(): string | null {
  return useSyncExternalStore(
    subscribe,
    () => localToday(),
    () => null,
  );
}
