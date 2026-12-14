'use client';

import { useEffect, useState } from 'react';
import { QUICK_ADD_EVENT } from '@/lib/quickAdd';
import { QuickAddDialog } from './QuickAddDialog';

/** Top-bar button that opens the quick-add dialog; the `q` shortcut does the same (see useShortcuts). */
export function QuickAddButton() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    // The `q` shortcut and an empty view's "Add a task" button ask for the dialog this way.
    const handleRequest = () => setOpen(true);
    window.addEventListener(QUICK_ADD_EVENT, handleRequest);
    return () => window.removeEventListener(QUICK_ADD_EVENT, handleRequest);
  }, []);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-keyshortcuts="q"
        aria-label="Quick add"
        className="flex shrink-0 items-center gap-2 rounded-md bg-foreground px-3 py-1.5 text-sm font-medium text-background"
      >
        <span aria-hidden="true">+</span>
        <span className="hidden sm:inline">Quick add</span>
        <kbd className="hidden rounded border border-background/40 px-1 text-xs font-normal sm:inline">
          Q
        </kbd>
      </button>
      {open && <QuickAddDialog onClose={() => setOpen(false)} />}
    </>
  );
}
