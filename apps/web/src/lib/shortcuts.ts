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

/** True for a plain press of `key` (no Ctrl/Cmd/Alt) outside any text field. */
export function isPlainShortcut(event: ShortcutEvent, key: string): boolean {
  if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return false;
  if (event.key.toLowerCase() !== key) return false;
  return !isTypingTarget(event.target);
}
