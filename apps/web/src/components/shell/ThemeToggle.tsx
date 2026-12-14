'use client';

import { useTheme } from '@/hooks/useTheme';
import { parseTheme, THEME_LABELS, THEMES } from '@/lib/theme';

/** Top-bar control to follow the system theme or force light or dark. */
export function ThemeToggle() {
  const [theme, setTheme] = useTheme();

  return (
    <>
      <label htmlFor="theme-select" className="sr-only">
        Theme
      </label>
      <select
        id="theme-select"
        value={theme}
        onChange={(event) => setTheme(parseTheme(event.target.value))}
        className="shrink-0 rounded-md border border-foreground/20 bg-background px-2 py-1.5 text-sm"
      >
        {THEMES.map((option) => (
          <option key={option} value={option}>
            {THEME_LABELS[option]}
          </option>
        ))}
      </select>
    </>
  );
}
