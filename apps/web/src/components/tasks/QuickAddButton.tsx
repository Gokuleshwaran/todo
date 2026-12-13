'use client';

import { useEffect, useState } from 'react';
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

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-keyshortcuts="q"
        className="mr-auto flex items-center gap-2 rounded-md bg-foreground px-3 py-1.5 text-sm font-medium text-background"
      >
        <span aria-hidden="true">+</span>
        <span>Quick add</span>
        <kbd className="rounded border border-background/40 px-1 text-xs font-normal">Q</kbd>
      </button>
      {open && <QuickAddDialog onClose={() => setOpen(false)} />}
    </>
  );
}
