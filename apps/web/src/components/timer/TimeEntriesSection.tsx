'use client';

import { useState } from 'react';
import type { Task, TimeEntry, TimeEntryKind } from '@todo/shared';
import { useToast } from '@/components/ui/ToastProvider';
import { useLocalToday } from '@/hooks/useLocalToday';
import { isOptimistic } from '@/hooks/useTasks';
import { useTaskEntries, useTimeEntryMutations } from '@/hooks/useTimeEntries';
import { dayHeading } from '@/lib/dates';
import { formatDuration } from '@/lib/duration';
import { TimeEntryForm } from './TimeEntryForm';

const KIND_LABELS: Record<TimeEntryKind, string> = {
  timer: 'Timer',
  pomodoro: 'Pomodoro',
  manual: 'Manual',
};

const smallButtonClass =
  'rounded-md border border-foreground/20 px-2 py-0.5 text-xs hover:bg-foreground/5';

/** The time entries of a task in its detail dialog: list, total, add, edit and delete. */
export function TimeEntriesSection({ task }: { task: Pick<Task, 'id' | 'tracked_seconds'> }) {
  const today = useLocalToday();
  const entries = useTaskEntries(task.id);
  const { add, update, remove } = useTimeEntryMutations(task.id);
  const toast = useToast();
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const failed = (what: string) => () =>
    toast({ tone: 'error', message: `Could not ${what} the time entry. It was undone.` });

  // Counted from the entries, so the total follows every change at once.
  const total =
    entries.data?.reduce((sum, entry) => sum + (entry.duration_seconds ?? 0), 0) ??
    task.tracked_seconds;

  function row(entry: TimeEntry) {
    const running = entry.ended_at === null;

    if (editingId === entry.id) {
      return (
        <TimeEntryForm
          initialDate={entry.entry_date}
          initialSeconds={entry.duration_seconds ?? 0}
          submitLabel="Save"
          onCancel={() => setEditingId(null)}
          onSubmit={(values) => {
            update.mutate({ id: entry.id, patch: values }, { onError: failed('change') });
            setEditingId(null);
          }}
        />
      );
    }

    return (
      <div className="flex items-center gap-3 text-sm">
        <span className="w-24 shrink-0">{dayHeading(entry.entry_date)}</span>
        <span className="w-16 shrink-0 tabular-nums">
          {running ? 'running' : formatDuration(entry.duration_seconds ?? 0)}
        </span>
        <span className="flex-1 text-xs opacity-70">{KIND_LABELS[entry.kind]}</span>
        {!running && !isOptimistic(entry) && (
          <>
            <button
              type="button"
              className={smallButtonClass}
              aria-label={`Edit the entry of ${dayHeading(entry.entry_date)}`}
              onClick={() => {
                setAdding(false);
                setEditingId(entry.id);
              }}
            >
              Edit
            </button>
            <button
              type="button"
              className={`${smallButtonClass} text-red-600`}
              aria-label={`Delete the entry of ${dayHeading(entry.entry_date)}`}
              onClick={() => remove.mutate(entry.id, { onError: failed('delete') })}
            >
              Delete
            </button>
          </>
        )}
      </div>
    );
  }

  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="text-sm font-medium">
        Time tracked{' '}
        <span className="font-normal opacity-70" aria-live="polite">
          ({formatDuration(total)})
        </span>
      </legend>

      {entries.isPending && (
        <p role="status" className="text-sm opacity-70">
          Loading time entries…
        </p>
      )}
      {entries.isError && (
        <p role="alert" className="text-sm text-red-600">
          Could not load the time entries.{' '}
          <button type="button" className="underline" onClick={() => void entries.refetch()}>
            Try again
          </button>
        </p>
      )}
      {entries.data?.length === 0 && <p className="text-sm opacity-70">No time tracked yet.</p>}
      {entries.data && entries.data.length > 0 && (
        <ul className="flex flex-col gap-1.5">
          {entries.data.map((entry) => (
            <li key={entry.id}>{row(entry)}</li>
          ))}
        </ul>
      )}

      {adding && today ? (
        <TimeEntryForm
          initialDate={today}
          submitLabel="Add"
          onCancel={() => setAdding(false)}
          onSubmit={(values) => {
            add.mutate(values, { onError: failed('add') });
            setAdding(false);
          }}
        />
      ) : (
        <button
          type="button"
          disabled={today === null}
          className={`${smallButtonClass} self-start`}
          onClick={() => {
            setEditingId(null);
            setAdding(true);
          }}
        >
          Add time
        </button>
      )}
    </fieldset>
  );
}
