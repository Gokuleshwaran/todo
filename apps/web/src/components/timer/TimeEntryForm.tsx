'use client';

import { useId, useState, type KeyboardEvent } from 'react';
import { durationError, secondsFromFields } from '@/lib/duration';

interface TimeEntryFormProps {
  initialDate: string;
  initialSeconds?: number;
  submitLabel: string;
  onSubmit: (values: { entry_date: string; duration_seconds: number }) => void;
  onCancel: () => void;
}

const fieldClass =
  'rounded-md border border-foreground/20 bg-transparent px-2 py-1 text-sm outline-none ' +
  'focus:border-foreground/60';

/**
 * Date, hours and minutes of a time entry. It sits inside the task dialog's
 * form, so it is not a <form> itself: Enter in a field saves the entry only.
 */
export function TimeEntryForm({
  initialDate,
  initialSeconds = 0,
  submitLabel,
  onSubmit,
  onCancel,
}: TimeEntryFormProps) {
  const id = useId();
  const [date, setDate] = useState(initialDate);
  const [hours, setHours] = useState(
    initialSeconds ? String(Math.floor(initialSeconds / 3600)) : '',
  );
  const [minutes, setMinutes] = useState(
    initialSeconds ? String(Math.round((initialSeconds % 3600) / 60)) : '',
  );
  const [error, setError] = useState<string | null>(null);

  function submit() {
    const seconds = secondsFromFields(hours, minutes);
    const problem = date ? durationError(seconds) : 'Pick a date.';
    if (problem || seconds === null) {
      setError(problem);
      return;
    }
    onSubmit({ entry_date: date, duration_seconds: seconds });
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key !== 'Enter') return;
    // Keep Enter from submitting the whole task dialog.
    event.preventDefault();
    submit();
  }

  return (
    <div className="flex flex-col gap-1">
      <div className="flex flex-wrap items-end gap-2">
        <div className="flex flex-col gap-0.5">
          <label htmlFor={`${id}-date`} className="text-xs opacity-70">
            Date
          </label>
          <input
            id={`${id}-date`}
            type="date"
            value={date}
            onChange={(event) => setDate(event.target.value)}
            onKeyDown={handleKeyDown}
            className={fieldClass}
          />
        </div>
        <div className="flex flex-col gap-0.5">
          <label htmlFor={`${id}-hours`} className="text-xs opacity-70">
            Hours
          </label>
          <input
            id={`${id}-hours`}
            type="number"
            min={0}
            max={24}
            inputMode="numeric"
            value={hours}
            onChange={(event) => setHours(event.target.value)}
            onKeyDown={handleKeyDown}
            className={`${fieldClass} w-16`}
          />
        </div>
        <div className="flex flex-col gap-0.5">
          <label htmlFor={`${id}-minutes`} className="text-xs opacity-70">
            Minutes
          </label>
          <input
            id={`${id}-minutes`}
            type="number"
            min={0}
            max={59}
            inputMode="numeric"
            value={minutes}
            onChange={(event) => setMinutes(event.target.value)}
            onKeyDown={handleKeyDown}
            className={`${fieldClass} w-16`}
          />
        </div>
        <button
          type="button"
          onClick={submit}
          className="rounded-md bg-foreground px-3 py-1 text-sm font-medium text-background"
        >
          {submitLabel}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="rounded-md border border-foreground/20 px-3 py-1 text-sm"
        >
          Cancel
        </button>
      </div>
      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
