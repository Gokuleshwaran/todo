/**
 * The task picked with the keyboard (j / k or the arrow keys) in the lists on
 * screen. Rows mark themselves with `data-task-row`; the shortcut handler walks
 * them in page order, so a page with several lists behaves as one long list.
 */
let selectedId: string | null = null;
const listeners = new Set<() => void>();

export const TASK_ROW_ATTRIBUTE = 'data-task-row';

export function getSelectedTaskId(): string | null {
  return selectedId;
}

export function setSelectedTaskId(id: string | null): void {
  if (id === selectedId) return;
  selectedId = id;
  for (const listener of listeners) listener();
}

export function subscribeSelectedTask(onChange: () => void): () => void {
  listeners.add(onChange);
  return () => {
    listeners.delete(onChange);
  };
}

/** The id to select after moving by `delta` in `ids` (page order); stops at both ends. */
export function nextSelection(ids: string[], current: string | null, delta: 1 | -1): string | null {
  if (ids.length === 0) return null;
  const index = current ? ids.indexOf(current) : -1;
  // Nothing selected yet: start at the top going down, at the bottom going up.
  if (index === -1) return (delta === 1 ? ids[0] : ids.at(-1)) ?? null;
  return ids[Math.min(ids.length - 1, Math.max(0, index + delta))] ?? null;
}
