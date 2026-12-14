import { useCallback, useSyncExternalStore } from 'react';

/**
 * Whether a CSS media query matches, such as `(min-width: 768px)`. False while
 * the page is pre-rendered on the server, where the screen is unknown.
 */
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const media = window.matchMedia(query);
      media.addEventListener('change', onChange);
      return () => media.removeEventListener('change', onChange);
    },
    [query],
  );

  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false,
  );
}
