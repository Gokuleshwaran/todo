'use client';

import { useTheme } from '@/hooks/useTheme';
import { THEME_LABELS, THEMES } from '@/lib/theme';

/** Sidebar control to follow the system theme or force light or dark. */
export function ThemeToggle() {
  const [theme, setTheme] = useTheme();

  return (
    <div
      role="group"
      aria-label="Theme"
      className="mx-3 mt-2 flex rounded-md border border-foreground/20 text-xs"
    >
      {THEMES.map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={option === theme}
          onClick={() => setTheme(option)}
          className={`flex-1 px-2 py-1 first:rounded-l-md last:rounded-r-md ${
            option === theme ? 'bg-foreground/10 font-medium' : 'opacity-80 hover:bg-foreground/5'
          }`}
        >
          {THEME_LABELS[option]}
        </button>
      ))}
    </div>
  );
}
