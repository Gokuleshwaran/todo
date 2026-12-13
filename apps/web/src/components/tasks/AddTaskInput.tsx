'use client';

import { useId, useState, type FormEvent } from 'react';
import { TASK_TITLE_MAX_LENGTH, type CreateTaskInput } from '@todo/shared';
import { useToast } from '@/components/ui/ToastProvider';
import { useCreateTask, type TaskListParams } from '@/hooks/useTasks';

interface AddTaskInputProps {
  /** The list this input sits in; the new task shows up there immediately. */
  list?: TaskListParams;
  /** Fields the view adds to every new task, such as today's date or a project. */
  defaults?: Omit<CreateTaskInput, 'title'>;
  /** Accessible name of the field; say which day or list when a page has several. */
  label?: string;
  /** For narrow places such as a calendar day: no button, Enter adds the task. */
  compact?: boolean;
}

export function AddTaskInput({
  list,
  defaults,
  label = 'Add task',
  compact = false,
}: AddTaskInputProps) {
  // A page can hold several of these (one per day in Upcoming), so ids must be unique.
  const inputId = useId();
  const errorId = `${inputId}-error`;
  const [title, setTitle] = useState('');
  const [error, setError] = useState<string | null>(null);
  const createTask = useCreateTask(list);
  const toast = useToast();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmed = title.trim();
    if (!trimmed) {
      setError('Enter a title for the task.');
      return;
    }
    if (trimmed.length > TASK_TITLE_MAX_LENGTH) {
      setError(`A title can be at most ${TASK_TITLE_MAX_LENGTH} characters.`);
      return;
    }

    setError(null);
    setTitle('');
    createTask.mutate(
      { ...defaults, title: trimmed },
      {
        onError: () => {
          // The optimistic row has been removed again; give the text back.
          setTitle((current) => current || trimmed);
          toast({ tone: 'error', message: 'Could not add the task. Please try again.' });
        },
      },
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-1">
      <div className="flex gap-2">
        <label htmlFor={inputId} className="sr-only">
          {label}
        </label>
        <input
          id={inputId}
          value={title}
          onChange={(event) => {
            setTitle(event.target.value);
            if (error) setError(null);
          }}
          placeholder="Add task"
          autoComplete="off"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className={
            'min-w-0 flex-1 rounded-md border border-foreground/20 bg-transparent text-sm outline-none focus:border-foreground/60 aria-[invalid=true]:border-red-500 ' +
            (compact ? 'px-2 py-1 text-xs' : 'px-3 py-2')
          }
        />
        <button
          type="submit"
          className={
            compact
              ? 'sr-only'
              : 'rounded-md bg-foreground px-3 py-2 text-sm font-medium text-background'
          }
        >
          Add
        </button>
      </div>
      {error && (
        <p id={errorId} className="text-sm text-red-600">
          {error}
        </p>
      )}
    </form>
  );
}
