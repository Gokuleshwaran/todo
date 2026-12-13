'use client';

import { useState } from 'react';
import {
  notificationState,
  requestNotificationPermission,
  type NotificationState,
} from '@/lib/notify';
import { beforeDue, REMINDER_SHORTCUTS } from '@/lib/reminders';

interface RemindControlProps {
  /** A datetime-local value in the user's time, or '' for no reminder. */
  value: string;
  onChange: (value: string) => void;
  /** The due date and time as entered in the dialog; the shortcuts count back from them. */
  dueDate: string;
  dueTime: string;
}

const fieldClass =
  'rounded-md border border-foreground/20 bg-transparent px-3 py-2 text-sm outline-none ' +
  'focus:border-foreground/60';
const shortcutClass =
  'rounded-md border border-foreground/20 px-2 py-0.5 text-xs hover:bg-foreground/5 ' +
  'disabled:opacity-40 disabled:hover:bg-transparent';

/** Picks when to be reminded of a task: a date and time, with shortcuts relative to the due time. */
export function RemindControl({ value, onChange, dueDate, dueTime }: RemindControlProps) {
  // Only read in the browser: the dialog is never part of the server-rendered page.
  const [permission, setPermission] = useState<NotificationState>(() => notificationState());
  const hasDueTime = Boolean(dueDate && dueTime);

  function set(next: string) {
    onChange(next);
    // Ask the first time a reminder is set; the click or typing counts as the user's action.
    if (next && permission === 'default') {
      void requestNotificationPermission().then(setPermission);
    }
  }

  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="text-sm font-medium">Remind me</legend>

      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor="task-remind-at" className="sr-only">
          Reminder date and time
        </label>
        <input
          id="task-remind-at"
          type="datetime-local"
          value={value}
          onChange={(event) => set(event.target.value)}
          className={fieldClass}
        />
        {value && (
          <button type="button" className={shortcutClass} onClick={() => onChange('')}>
            Clear
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {REMINDER_SHORTCUTS.map((shortcut) => (
          <button
            key={shortcut.minutes}
            type="button"
            disabled={!hasDueTime}
            className={shortcutClass}
            onClick={() => set(beforeDue(dueDate, dueTime, shortcut.minutes))}
          >
            {shortcut.label}
          </button>
        ))}
        {!hasDueTime && (
          <span className="text-xs opacity-60">Set a due date and time to use these.</span>
        )}
      </div>

      {value && permission === 'denied' && (
        <p className="text-xs text-red-600">
          Notifications are blocked for this site, so the reminder will show inside the app instead.
          To get browser notifications, allow them for this site in your browser’s site settings
          (the icon next to the address), then reload the page.
        </p>
      )}
      {value && permission === 'unsupported' && (
        <p className="text-xs opacity-70">
          This browser has no notifications; the reminder will show inside the app.
        </p>
      )}
      {value && (
        <p className="text-xs opacity-60">Reminders appear while the app is open in a tab.</p>
      )}
    </fieldset>
  );
}
