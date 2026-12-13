'use client';

import { useState } from 'react';
import { FocusSettingsDialog } from './FocusSettingsDialog';

/** Sidebar entry that opens the focus (Pomodoro) settings. */
export function FocusSettingsButton() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="rounded-md px-3 py-1.5 text-left text-sm opacity-80 hover:bg-foreground/5"
      >
        Focus settings
      </button>
      {open && <FocusSettingsDialog onClose={() => setOpen(false)} />}
    </>
  );
}
