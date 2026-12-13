'use client';

import {
  describeRecurrence,
  RECURRENCE_MAX_INTERVAL,
  WEEKDAY_SHORT_NAMES,
  type Recurrence,
  type RecurrenceFreq,
} from '@todo/shared';

interface RepeatControlProps {
  value: Recurrence | null;
  onChange: (rule: Recurrence | null) => void;
}

const FREQ_OPTIONS: { value: RecurrenceFreq; label: string; unit: string }[] = [
  { value: 'daily', label: 'Daily', unit: 'day' },
  { value: 'weekly', label: 'Weekly', unit: 'week' },
  { value: 'monthly', label: 'Monthly', unit: 'month' },
];

const fieldClass =
  'rounded-md border border-foreground/20 bg-transparent px-3 py-2 text-sm outline-none ' +
  'focus:border-foreground/60';

/** Picks a repeat rule: none, daily, weekly (with weekdays) or monthly, every N. */
export function RepeatControl({ value, onChange }: RepeatControlProps) {
  const unit = FREQ_OPTIONS.find((option) => option.value === value?.freq)?.unit ?? '';

  function setFreq(freq: string) {
    if (freq === '') {
      onChange(null);
      return;
    }
    // Weekdays only make sense for weekly; the interval is kept.
    onChange({ freq: freq as RecurrenceFreq, interval: value?.interval ?? 1 });
  }

  function setInterval(text: string) {
    if (!value) return;
    const parsed = Math.round(Number(text));
    const interval = Math.min(RECURRENCE_MAX_INTERVAL, Math.max(1, parsed || 1));
    onChange({ ...value, interval });
  }

  function toggleWeekday(day: number) {
    if (!value) return;
    const current = value.weekdays ?? [];
    const next = current.includes(day)
      ? current.filter((item) => item !== day)
      : [...current, day].sort((a, b) => a - b);
    // No day ticked means "on the weekday of the due date".
    const rest: Recurrence = { freq: value.freq, interval: value.interval };
    onChange(next.length > 0 ? { ...rest, weekdays: next } : rest);
  }

  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="text-sm font-medium">Repeat</legend>

      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor="task-repeat" className="sr-only">
          Repeat
        </label>
        <select
          id="task-repeat"
          value={value?.freq ?? ''}
          onChange={(event) => setFreq(event.target.value)}
          className={fieldClass}
        >
          <option value="">Does not repeat</option>
          {FREQ_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>

        {value && (
          <span className="flex items-center gap-2 text-sm">
            <label htmlFor="task-repeat-interval">Every</label>
            <input
              id="task-repeat-interval"
              type="number"
              min={1}
              max={RECURRENCE_MAX_INTERVAL}
              value={value.interval}
              onChange={(event) => setInterval(event.target.value)}
              className={`${fieldClass} w-20`}
            />
            <span>{value.interval === 1 ? unit : `${unit}s`}</span>
          </span>
        )}
      </div>

      {value?.freq === 'weekly' && (
        <div
          role="group"
          aria-label="Repeat on weekdays"
          className="flex flex-wrap gap-x-3 gap-y-1"
        >
          {WEEKDAY_SHORT_NAMES.map((name, day) => (
            <label key={name} className="flex cursor-pointer items-center gap-1 text-sm">
              <input
                type="checkbox"
                checked={value.weekdays?.includes(day) ?? false}
                onChange={() => toggleWeekday(day)}
                className="h-4 w-4"
              />
              {name}
            </label>
          ))}
        </div>
      )}

      {value && (
        <p className="text-xs opacity-70">
          {describeRecurrence(value)}
          {value.freq === 'weekly' && !value.weekdays && ', on the weekday of the due date'}. The
          next one is created when you complete this task.
        </p>
      )}
    </fieldset>
  );
}
