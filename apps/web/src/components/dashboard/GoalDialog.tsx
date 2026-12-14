'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { DAILY_TASK_GOAL_MAX, DAILY_TASK_GOAL_MIN, dailyTaskGoalSchema } from '@todo/shared';

interface GoalDialogProps {
  /** The goal as it is now. */
  goal: number | null;
  /** Saves a new goal, or null to have none. */
  onSave: (goal: number | null) => void;
  onClose: () => void;
}

const buttonClass = 'rounded-md border border-foreground/20 px-3 py-2 text-sm';

/** Sets, changes or clears the number of tasks to complete per day. */
export function GoalDialog({ goal, onSave, onClose }: GoalDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [value, setValue] = useState(goal === null ? '' : String(goal));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  const save = (next: number | null) => {
    onSave(next);
    dialogRef.current?.close();
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const parsed = dailyTaskGoalSchema.safeParse(value.trim() === '' ? Number.NaN : Number(value));
    if (!parsed.success || parsed.data === null) {
      setError(`Enter a whole number from ${DAILY_TASK_GOAL_MIN} to ${DAILY_TASK_GOAL_MAX}.`);
      return;
    }
    save(parsed.data);
  };

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      aria-labelledby="goal-dialog-title"
      className="m-auto w-full max-w-sm rounded-lg border border-foreground/20 bg-background p-0 text-foreground backdrop:bg-black/40"
    >
      <form onSubmit={submit} noValidate className="flex flex-col gap-4 p-6">
        <h2 id="goal-dialog-title" className="text-lg font-semibold">
          Daily goal
        </h2>
        <div className="flex flex-col gap-1">
          <label htmlFor="goal-dialog-input" className="text-sm">
            Tasks to complete per day
          </label>
          <input
            id="goal-dialog-input"
            type="number"
            inputMode="numeric"
            min={DAILY_TASK_GOAL_MIN}
            max={DAILY_TASK_GOAL_MAX}
            step={1}
            autoFocus
            value={value}
            onChange={(event) => {
              setValue(event.target.value);
              setError(null);
            }}
            aria-invalid={error !== null}
            aria-describedby={error ? 'goal-dialog-error' : 'goal-dialog-hint'}
            className="w-24 rounded-md border border-foreground/20 bg-background px-3 py-2 text-sm"
          />
          {error ? (
            <p id="goal-dialog-error" role="alert" className="text-xs text-danger">
              {error}
            </p>
          ) : (
            <p id="goal-dialog-hint" className="text-xs opacity-70">
              Your streak still counts any day with at least one completed task.
            </p>
          )}
        </div>
        <div className="flex flex-wrap justify-end gap-2">
          {goal !== null && (
            <button type="button" onClick={() => save(null)} className={`${buttonClass} mr-auto`}>
              Remove goal
            </button>
          )}
          <button type="button" onClick={() => dialogRef.current?.close()} className={buttonClass}>
            Cancel
          </button>
          <button type="submit" className={`${buttonClass} bg-foreground text-background`}>
            Save
          </button>
        </div>
      </form>
    </dialog>
  );
}
