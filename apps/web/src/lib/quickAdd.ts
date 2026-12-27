/** Fired to open the quick-add dialog from anywhere; the top-bar button listens for it. */
export const QUICK_ADD_EVENT = 'todo:quick-add';

export function openQuickAdd(): void {
  window.dispatchEvent(new Event(QUICK_ADD_EVENT));
}
