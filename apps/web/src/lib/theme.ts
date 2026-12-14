export const THEMES = ['system', 'light', 'dark'] as const;
export type Theme = (typeof THEMES)[number];

/** The localStorage key the choice is remembered under. */
export const THEME_KEY = 'theme';

export const THEME_LABELS: Record<Theme, string> = {
  system: 'System',
  light: 'Light',
  dark: 'Dark',
};

/** A stored value as a theme; anything unknown follows the system. */
export function parseTheme(value: string | null | undefined): Theme {
  return THEMES.find((theme) => theme === value) ?? 'system';
}

/** The `data-theme` value for a theme; null (no attribute) lets the CSS follow the system. */
export function themeAttribute(theme: Theme): 'light' | 'dark' | null {
  return theme === 'system' ? null : theme;
}

/** Sets the theme on the page. */
export function applyTheme(theme: Theme): void {
  const value = themeAttribute(theme);
  const root = document.documentElement;
  if (value) root.setAttribute('data-theme', value);
  else root.removeAttribute('data-theme');
}

/**
 * Runs before the first paint, so a stored light or dark choice does not
 * flash the other theme. Kept in step with parseTheme and applyTheme.
 */
export const THEME_SCRIPT = `try{var t=localStorage.getItem(${JSON.stringify(THEME_KEY)});if(t==='light'||t==='dark')document.documentElement.setAttribute('data-theme',t)}catch(e){}`;
