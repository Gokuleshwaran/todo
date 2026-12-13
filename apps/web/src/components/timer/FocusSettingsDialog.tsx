'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { POMODORO_MAX_MINUTES } from '@todo/shared';
import { usePomodoroSettings } from '@/hooks/usePomodoroSettings';
import { BREAK_MAX_MINUTES, parseMinutes } from '@/lib/pomodoro';

const fieldClass =
  'w-24 rounded-md border border-foreground/20 bg-transparent px-3 py-2 text-sm outline-none ' +
  'focus:border-foreground/60';

/** Settings for focus sessions: how long to work and how long to rest. */
export function FocusSettingsDialog({ onClose }: { onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const settings = usePomodoroSettings();
  const [work, setWork] = useState(String(settings.workMinutes));
  const [rest, setRest] = useState(String(settings.breakMinutes));

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    settings.save(
      parseMinutes(work, settings.workMinutes, POMODORO_MAX_MINUTES),
      parseMinutes(rest, settings.breakMinutes, BREAK_MAX_MINUTES),
    );
    dialogRef.current?.close();
  }

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      aria-labelledby="focus-settings-title"
      className="m-auto w-full max-w-sm rounded-lg border border-foreground/20 bg-background p-0 text-foreground backdrop:bg-black/40"
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4 p-6">
        <h2 id="focus-settings-title" className="text-lg font-semibold">
          Focus settings
        </h2>
        <div className="flex items-center justify-between gap-3">
          <label htmlFor="focus-work-minutes" className="text-sm font-medium">
            Focus length (minutes)
          </label>
          <input
            id="focus-work-minutes"
            type="number"
            min={1}
            max={POMODORO_MAX_MINUTES}
            required
            value={work}
            onChange={(event) => setWork(event.target.value)}
            className={fieldClass}
          />
        </div>
        <div className="flex items-center justify-between gap-3">
          <label htmlFor="focus-break-minutes" className="text-sm font-medium">
            Break length (minutes)
          </label>
          <input
            id="focus-break-minutes"
            type="number"
            min={1}
            max={BREAK_MAX_MINUTES}
            required
            value={rest}
            onChange={(event) => setRest(event.target.value)}
            className={fieldClass}
          />
        </div>
        <p className="text-xs opacity-70">
          Used for the next session you start. Saved in this browser.
        </p>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            className="rounded-md border border-foreground/20 px-3 py-2 text-sm"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="rounded-md bg-foreground px-3 py-2 text-sm font-medium text-background"
          >
            Save
          </button>
        </div>
      </form>
    </dialog>
  );
}
