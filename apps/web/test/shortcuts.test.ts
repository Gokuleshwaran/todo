import { describe, expect, it } from 'vitest';
import {
  createShortcutMatcher,
  isTypingTarget,
  NAV_SHORTCUTS,
  SEQUENCE_TIMEOUT_MS,
  shortcutHelp,
} from '@/lib/shortcuts';
import { nextSelection } from '@/lib/listSelection';

function target(value: Record<string, unknown>) {
  return value as unknown as EventTarget;
}

function press(key: string, overrides: Record<string, unknown> = {}) {
  return {
    key,
    ctrlKey: false,
    metaKey: false,
    altKey: false,
    target: target({ tagName: 'BODY' }),
    ...overrides,
  };
}

describe('isTypingTarget', () => {
  it('is true in fields and editable content', () => {
    expect(isTypingTarget(target({ tagName: 'INPUT' }))).toBe(true);
    expect(isTypingTarget(target({ tagName: 'TEXTAREA' }))).toBe(true);
    expect(isTypingTarget(target({ tagName: 'SELECT' }))).toBe(true);
    expect(isTypingTarget(target({ tagName: 'DIV', isContentEditable: true }))).toBe(true);
    expect(isTypingTarget(target({ tagName: 'BUTTON' }))).toBe(false);
    expect(isTypingTarget(null)).toBe(false);
  });
});

describe('shortcut matcher', () => {
  it('goes to a view with g then its key', () => {
    for (const [key, { href }] of Object.entries(NAV_SHORTCUTS)) {
      const match = createShortcutMatcher();
      expect(match(press('g'), 0)).toBe('pending');
      expect(match(press(key), 200)).toEqual({ type: 'navigate', href });
    }
  });

  it('covers the seven views of the story', () => {
    expect(
      Object.fromEntries(Object.entries(NAV_SHORTCUTS).map(([key, to]) => [key, to.href])),
    ).toEqual({
      t: '/today',
      u: '/upcoming',
      i: '/inbox',
      b: '/board',
      c: '/calendar',
      m: '/my-day',
      d: '/dashboard',
    });
  });

  it('forgets the g after the timeout, after another key, and after one use', () => {
    const late = createShortcutMatcher();
    late(press('g'), 0);
    expect(late(press('t'), SEQUENCE_TIMEOUT_MS + 1)).toBeNull();

    const interrupted = createShortcutMatcher();
    interrupted(press('g'), 0);
    expect(interrupted(press('z'), 100)).toBeNull();
    expect(interrupted(press('t'), 200)).toBeNull();

    const once = createShortcutMatcher();
    once(press('g'), 0);
    once(press('t'), 100);
    expect(once(press('t'), 200)).toBeNull();
  });

  it('maps the single keys, in either case', () => {
    const match = createShortcutMatcher();
    expect(match(press('/'), 0)).toEqual({ type: 'search' });
    expect(match(press('q'), 0)).toEqual({ type: 'quick-add' });
    expect(match(press('Q'), 0)).toEqual({ type: 'quick-add' });
    expect(match(press('?'), 0)).toEqual({ type: 'help' });
    expect(match(press('j'), 0)).toEqual({ type: 'select', delta: 1 });
    expect(match(press('ArrowDown'), 0)).toEqual({ type: 'select', delta: 1 });
    expect(match(press('k'), 0)).toEqual({ type: 'select', delta: -1 });
    expect(match(press('ArrowUp'), 0)).toEqual({ type: 'select', delta: -1 });
    expect(match(press('Enter'), 0)).toEqual({ type: 'open' });
    expect(match(press('x'), 0)).toEqual({ type: 'complete' });
    expect(match(press('z'), 0)).toBeNull();
  });

  it('never fires while typing, with a modifier, or on a held key', () => {
    const match = createShortcutMatcher();
    for (const tagName of ['INPUT', 'TEXTAREA', 'SELECT']) {
      expect(match(press('q', { target: target({ tagName }) }), 0)).toBeNull();
      expect(match(press('g', { target: target({ tagName }) }), 0)).toBeNull();
    }
    expect(
      match(press('x', { target: target({ tagName: 'DIV', isContentEditable: true }) }), 0),
    ).toBeNull();
    expect(match(press('q', { ctrlKey: true }), 0)).toBeNull();
    expect(match(press('q', { metaKey: true }), 0)).toBeNull();
    expect(match(press('q', { altKey: true }), 0)).toBeNull();
    expect(match(press('j', { repeat: true }), 0)).toBeNull();
  });

  it('does not start a go-to from a g typed in a field', () => {
    const match = createShortcutMatcher();
    match(press('g', { target: target({ tagName: 'INPUT' }) }), 0);
    expect(match(press('t'), 100)).toBeNull();
  });

  it('leaves Enter to a focused button or link', () => {
    const match = createShortcutMatcher();
    expect(match(press('Enter', { target: target({ tagName: 'BUTTON' }) }), 0)).toBeNull();
    expect(match(press('Enter', { target: target({ tagName: 'A' }) }), 0)).toBeNull();
    expect(match(press('x', { target: target({ tagName: 'BUTTON' }) }), 0)).toEqual({
      type: 'complete',
    });
  });
});

describe('shortcutHelp', () => {
  it('lists every navigation target and single key', () => {
    const help = shortcutHelp();
    const labels = help.flatMap((group) => group.items.map((item) => item.label));

    expect(help.map((group) => group.group)).toEqual(['Go to', 'Actions', 'Task lists']);
    expect(labels).toEqual(expect.arrayContaining(['Today', 'Dashboard', 'Search tasks']));
    expect(help[0]?.items[0]).toEqual({ label: 'Today', keys: [['g', 't']] });
    expect(help[2]?.items[0]?.keys).toEqual([['j'], ['↓']]);
  });
});

describe('nextSelection', () => {
  const ids = ['a', 'b', 'c'];

  it('starts at the top going down and at the bottom going up', () => {
    expect(nextSelection(ids, null, 1)).toBe('a');
    expect(nextSelection(ids, null, -1)).toBe('c');
    expect(nextSelection(ids, 'gone', 1)).toBe('a');
  });

  it('moves one step and stops at both ends', () => {
    expect(nextSelection(ids, 'a', 1)).toBe('b');
    expect(nextSelection(ids, 'c', 1)).toBe('c');
    expect(nextSelection(ids, 'b', -1)).toBe('a');
    expect(nextSelection(ids, 'a', -1)).toBe('a');
  });

  it('has nothing to select in an empty list', () => {
    expect(nextSelection([], null, 1)).toBeNull();
  });
});
