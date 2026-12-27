import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  getSelectedTaskId,
  nextSelection,
  setSelectedTaskId,
  TASK_ROW_ATTRIBUTE,
} from '@/lib/listSelection';
import { openQuickAdd } from '@/lib/quickAdd';
import { createShortcutMatcher, type ShortcutAction } from '@/lib/shortcuts';

const rows = () => [...document.querySelectorAll<HTMLElement>(`[${TASK_ROW_ATTRIBUTE}]`)];
const idOf = (row: HTMLElement) => row.getAttribute(TASK_ROW_ATTRIBUTE) ?? '';
const selectedRow = () => rows().find((row) => idOf(row) === getSelectedTaskId());

/**
 * The app's keyboard shortcuts, registered once in the app shell. Returns
 * whether the help dialog is open and how to close it.
 */
export function useShortcuts(): { helpOpen: boolean; closeHelp: () => void } {
  const router = useRouter();
  const [helpOpen, setHelpOpen] = useState(false);
  const match = useMemo(() => createShortcutMatcher(), []);

  useEffect(() => {
    /** Returns false when there was nothing to act on, so the key keeps its normal meaning. */
    function run(action: ShortcutAction): boolean {
      switch (action.type) {
        case 'navigate':
          router.push(action.href);
          return true;
        case 'search':
          document.getElementById('task-search')?.focus();
          return true;
        case 'quick-add':
          openQuickAdd();
          return true;
        case 'help':
          setHelpOpen(true);
          return true;
        case 'select': {
          const all = rows();
          const next = nextSelection(all.map(idOf), getSelectedTaskId(), action.delta);
          if (!next) return false;
          setSelectedTaskId(next);
          all.find((row) => idOf(row) === next)?.scrollIntoView({ block: 'nearest' });
          return true;
        }
        case 'open': {
          const button = selectedRow()?.querySelector<HTMLElement>('[data-task-open]');
          button?.click();
          return Boolean(button);
        }
        case 'complete': {
          const checkbox = selectedRow()?.querySelector<HTMLElement>('input[type="checkbox"]');
          checkbox?.click();
          return Boolean(checkbox);
        }
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      // An open dialog (edit, delete, quick add, this help) keeps the keyboard to itself.
      if (document.querySelector('dialog[open]')) return;

      const action = match(event, Date.now());
      if (!action || action === 'pending') return;
      // Stops "/" or "q" from being typed into the field that gets focus, and arrows from scrolling.
      if (run(action)) event.preventDefault();
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [match, router]);

  return { helpOpen, closeHelp: () => setHelpOpen(false) };
}
