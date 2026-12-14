import { useCallback, useEffect } from 'react';
import { applyTheme, parseTheme, THEME_KEY, type Theme } from '@/lib/theme';
import { useStoredValue } from './useStoredValue';

/** The chosen theme (system, light or dark), remembered in this browser and applied to the page. */
export function useTheme(): [Theme, (theme: Theme) => void] {
  const [stored, setStored] = useStoredValue(THEME_KEY, 'system');
  const theme = parseTheme(stored);

  // Also follows a change made in another tab.
  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  const setTheme = useCallback((next: Theme) => setStored(next), [setStored]);

  return [theme, setTheme];
}
