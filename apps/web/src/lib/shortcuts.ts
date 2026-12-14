interface ShortcutEvent {
  key: string;
  ctrlKey: boolean;
  metaKey: boolean;
  altKey: boolean;
  repeat?: boolean;
  target: EventTarget | null;
}

interface TargetLike {
  tagName?: string;
  isContentEditable?: boolean;
}

const TYPING_TAGS = new Set(['INPUT', 'TEXTAREA', 'SELECT']);

/** True when the key press happened in a field the user is typing into. */
export function isTypingTarget(target: EventTarget | null): boolean {
  const element = target as TargetLike | null;
  if (!element) return false;
  return TYPING_TAGS.has(element.tagName ?? '') || element.isContentEditable === true;
}

/** Where `g` followed by a key goes. */
export const NAV_SHORTCUTS: Record<string, { href: string; label: string }> = {
  t: { href: '/today', label: 'Today' },
  u: { href: '/upcoming', label: 'Upcoming' },
  i: { href: '/inbox', label: 'Inbox' },
  b: { href: '/board', label: 'Board' },
  c: { href: '/calendar', label: 'Calendar' },
  m: { href: '/my-day', label: 'My Day' },
  d: { href: '/dashboard', label: 'Dashboard' },
};

export type ShortcutAction =
  | { type: 'navigate'; href: string }
  | { type: 'search' }
  | { type: 'quick-add' }
  | { type: 'help' }
  /** Move the selection in a task list down (1) or up (-1). */
  | { type: 'select'; delta: 1 | -1 }
  | { type: 'open' }
  | { type: 'complete' };

/** Single keys and what they do. `label` is the text of the help dialog. */
const KEY_SHORTCUTS: { keys: string[]; label: string; group: string; action: ShortcutAction }[] = [
  { keys: ['/'], label: 'Search tasks', group: 'Actions', action: { type: 'search' } },
  { keys: ['q'], label: 'Quick add a task', group: 'Actions', action: { type: 'quick-add' } },
  { keys: ['?'], label: 'Show this help', group: 'Actions', action: { type: 'help' } },
  {
    keys: ['j', 'ArrowDown'],
    label: 'Select the next task',
    group: 'Task lists',
    action: { type: 'select', delta: 1 },
  },
  {
    keys: ['k', 'ArrowUp'],
    label: 'Select the previous task',
    group: 'Task lists',
    action: { type: 'select', delta: -1 },
  },
  {
    keys: ['Enter'],
    label: 'Open the selected task',
    group: 'Task lists',
    action: { type: 'open' },
  },
  {
    keys: ['x'],
    label: 'Complete or reopen the selected task',
    group: 'Task lists',
    action: { type: 'complete' },
  },
];

const KEY_NAMES: Record<string, string> = { ArrowDown: '↓', ArrowUp: '↑' };

export interface ShortcutHelp {
  group: string;
  items: {
    label: string;
    /** Alternatives, each a sequence of keys: `[['g', 't']]`, or `[['j'], ['↓']]`. */
    keys: string[][];
  }[];
}

/** Every shortcut, grouped, for the help dialog. Built from the same lists the matcher uses. */
export function shortcutHelp(): ShortcutHelp[] {
  const groups: ShortcutHelp[] = [
    {
      group: 'Go to',
      items: Object.entries(NAV_SHORTCUTS).map(([key, target]) => ({
        label: target.label,
        keys: [['g', key]],
      })),
    },
  ];
  for (const shortcut of KEY_SHORTCUTS) {
    let group = groups.find((candidate) => candidate.group === shortcut.group);
    if (!group) {
      group = { group: shortcut.group, items: [] };
      groups.push(group);
    }
    group.items.push({
      label: shortcut.label,
      keys: shortcut.keys.map((key) => [KEY_NAMES[key] ?? key]),
    });
  }
  return groups;
}

const ACTIVATING_TAGS = new Set(['BUTTON', 'A', 'SUMMARY']);
/** How long after `g` the second key still counts. */
export const SEQUENCE_TIMEOUT_MS = 1500;

/**
 * Turns key presses into shortcut actions, remembering a `g` that starts a
 * "go to" sequence. `now` is a timestamp in milliseconds. Returns `pending`
 * for that first `g`, and null for a key that is not a shortcut here.
 */
export function createShortcutMatcher() {
  let goSince: number | null = null;

  return function match(event: ShortcutEvent, now: number): ShortcutAction | 'pending' | null {
    const going = goSince !== null && now - goSince <= SEQUENCE_TIMEOUT_MS;
    goSince = null;

    if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return null;
    if (isTypingTarget(event.target)) return null;

    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;

    if (going) {
      const target = NAV_SHORTCUTS[key];
      if (target) return { type: 'navigate', href: target.href };
    }
    if (key === 'g') {
      goSince = now;
      return 'pending';
    }

    // Enter on a focused button or link belongs to that control.
    const tag = (event.target as TargetLike | null)?.tagName ?? '';
    if (key === 'Enter' && ACTIVATING_TAGS.has(tag)) return null;

    return KEY_SHORTCUTS.find((shortcut) => shortcut.keys.includes(key))?.action ?? null;
  };
}
