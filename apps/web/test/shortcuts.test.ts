import { describe, expect, it } from 'vitest';
import { isPlainShortcut } from '@/lib/shortcuts';

function press(overrides: Record<string, unknown> = {}) {
  return {
    key: 'q',
    ctrlKey: false,
    metaKey: false,
    altKey: false,
    target: { tagName: 'BODY' } as unknown as EventTarget,
    ...overrides,
  };
}

function target(value: Record<string, unknown>) {
  return value as unknown as EventTarget;
}

describe('isPlainShortcut', () => {
  it('matches a plain q, in either case', () => {
    expect(isPlainShortcut(press(), 'q')).toBe(true);
    expect(isPlainShortcut(press({ key: 'Q' }), 'q')).toBe(true);
  });

  it('ignores other keys, modifier combinations and held keys', () => {
    expect(isPlainShortcut(press({ key: 'w' }), 'q')).toBe(false);
    expect(isPlainShortcut(press({ ctrlKey: true }), 'q')).toBe(false);
    expect(isPlainShortcut(press({ metaKey: true }), 'q')).toBe(false);
    expect(isPlainShortcut(press({ altKey: true }), 'q')).toBe(false);
    expect(isPlainShortcut(press({ repeat: true }), 'q')).toBe(false);
  });

  it('ignores q typed into an input, textarea, select or editable element', () => {
    for (const tagName of ['INPUT', 'TEXTAREA', 'SELECT']) {
      expect(isPlainShortcut(press({ target: target({ tagName }) }), 'q')).toBe(false);
    }
    expect(
      isPlainShortcut(press({ target: target({ tagName: 'DIV', isContentEditable: true }) }), 'q'),
    ).toBe(false);
  });

  it('works when the event has no target', () => {
    expect(isPlainShortcut(press({ target: null }), 'q')).toBe(true);
  });
});
