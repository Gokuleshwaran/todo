'use client';

import { useEffect, useState } from 'react';
import { QUICK_ADD_EVENT } from '@/lib/quickAdd';
import { isPlainShortcut } from '@/lib/shortcuts';
import { QuickAddDialog } from './QuickAddDialog';

/** Top-bar button that opens the quick-add dialog; pressing `q` does the same. */
export function QuickAddButton() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (!isPlainShortcut(event, 'q')) return;
      // Leave the key alone while another dialog (edit, delete) is open.
      if (document.querySelector('dialog[open]')) return;

      // Stops the "q" from being typed into the title field that gets focus.
      event.preventDefault();
      setOpen(true);
    }

    // An empty view's "Add a task" button asks for the dialog this way.
    const handleRequest = () => setOpen(true);

    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener(QUICK_ADD_EVENT, handleRequest);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener(QUICK_ADD_EVENT, handleRequest);
    };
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
