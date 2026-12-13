'use client';

import { useState } from 'react';
import { ManageTagsDialog } from './ManageTagsDialog';

/** Sidebar entry that opens the manage-tags dialog. */
export function ManageTagsButton() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="rounded-md px-3 py-1.5 text-left text-sm opacity-80 hover:bg-foreground/5"
      >
        Manage tags
      </button>
      {open && <ManageTagsDialog onClose={() => setOpen(false)} />}
    </>
  );
}
