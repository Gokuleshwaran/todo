import { describe, expect, it } from 'vitest';
import { parseTheme, THEME_SCRIPT, themeAttribute } from '../src/lib/theme';

describe('parseTheme', () => {
  it('keeps a known theme and falls back to the system', () => {
    expect(parseTheme('light')).toBe('light');
    expect(parseTheme('dark')).toBe('dark');
    expect(parseTheme('system')).toBe('system');
    expect(parseTheme('sepia')).toBe('system');
    expect(parseTheme('')).toBe('system');
    expect(parseTheme(null)).toBe('system');
  });
});

describe('themeAttribute', () => {
  it('sets no attribute for the system theme', () => {
    expect(themeAttribute('system')).toBeNull();
    expect(themeAttribute('light')).toBe('light');
    expect(themeAttribute('dark')).toBe('dark');
  });
});

describe('THEME_SCRIPT', () => {
  const run = (stored: string | null) => {
    const attributes = new Map<string, string>();
    const document = {
      documentElement: {
        setAttribute: (name: string, value: string) => attributes.set(name, value),
      },
    };
    const localStorage = { getItem: () => stored };
    new Function('document', 'localStorage', THEME_SCRIPT)(document, localStorage);
    return attributes.get('data-theme') ?? null;
  };

  it('applies a stored light or dark theme and nothing else', () => {
    expect(run('dark')).toBe('dark');
    expect(run('light')).toBe('light');
    expect(run('system')).toBeNull();
    expect(run(null)).toBeNull();
    expect(run('sepia')).toBeNull();
  });

  it('does not throw when storage is blocked', () => {
    const blocked = {
      getItem: () => {
        throw new Error('blocked');
      },
    };
    expect(() => new Function('document', 'localStorage', THEME_SCRIPT)({}, blocked)).not.toThrow();
  });
});
