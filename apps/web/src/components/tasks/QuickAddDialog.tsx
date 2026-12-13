'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { createTaskSchema, TASK_TITLE_MAX_LENGTH, type CreateTaskInput } from '@todo/shared';
import { useToast } from '@/components/ui/ToastProvider';
import { useCreateTask, type TaskListParams } from '@/hooks/useTasks';
import { ProjectSelect } from '@/components/projects/ProjectSelect';
import { PRIORITY_OPTIONS } from './PriorityFlag';

interface QuickAddDialogProps {
  onClose: () => void;
  /** Fills in the due date, for example the calendar day that was clicked. */
  defaultDueDate?: string;
  /** A list the new task should appear in straight away. */
  list?: TaskListParams;
}

const fieldClass =
  'w-full rounded-md border border-foreground/20 bg-transparent px-3 py-2 text-sm outline-none ' +
  'focus:border-foreground/60 disabled:opacity-50';

/**
 * Small dialog for adding a task from anywhere. Enter saves and closes; Esc
 * closes (it is a native modal <dialog>).
 */
export function QuickAddDialog({ onClose, defaultDueDate = '', list }: QuickAddDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const createTask = useCreateTask(list);
  const toast = useToast();

  const [title, setTitle] = useState('');
  const [dueDate, setDueDate] = useState(defaultDueDate);
  const [priority, setPriority] = useState(4);
  const [projectId, setProjectId] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  function close() {
    dialogRef.current?.close();
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const input: CreateTaskInput = { title, priority };
    if (dueDate) input.due_date = dueDate;
    if (projectId) input.project_id = projectId;

    const parsed = createTaskSchema.safeParse(input);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Check the fields and try again.');
      return;
    }

    createTask.mutate(input, {
      onSuccess: (task) => toast({ message: `Added “${task.title}”.` }),
      onError: () =>
        toast({ tone: 'error', message: `Could not add “${title.trim()}”. Please try again.` }),
    });
    close();
  }

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      aria-labelledby="quick-add-title"
      className="m-auto w-full max-w-md rounded-lg border border-foreground/20 bg-background p-0 text-foreground backdrop:bg-black/40"
    >
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4 p-6">
        <h2 id="quick-add-title" className="text-lg font-semibold">
          Quick add
        </h2>

        <div className="flex flex-col gap-1">
          <label htmlFor="quick-add-task-title" className="text-sm font-medium">
            Title
          </label>
          <input
            id="quick-add-task-title"
            value={title}
            onChange={(event) => {
              setTitle(event.target.value);
              if (error) setError(null);
            }}
            maxLength={TASK_TITLE_MAX_LENGTH}
            autoFocus
            autoComplete="off"
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? 'quick-add-error' : undefined}
            className={fieldClass}
          />
          {error && (
            <p id="quick-add-error" role="alert" className="text-sm text-red-600">
              {error}
            </p>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1">
            <label htmlFor="quick-add-due-date" className="text-sm font-medium">
              Due date
            </label>
            <input
              id="quick-add-due-date"
              type="date"
              value={dueDate}
              onChange={(event) => setDueDate(event.target.value)}
              className={fieldClass}
            />
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="quick-add-priority" className="text-sm font-medium">
              Priority
            </label>
            <select
              id="quick-add-priority"
              value={priority}
              onChange={(event) => setPriority(Number(event.target.value))}
              className={fieldClass}
            >
              {PRIORITY_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="quick-add-project" className="text-sm font-medium">
            Project
          </label>
          <ProjectSelect
            id="quick-add-project"
            value={projectId}
            onChange={setProjectId}
            className={fieldClass}
          />
        </div>

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={close}
            className="rounded-md border border-foreground/20 px-3 py-2 text-sm"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="rounded-md bg-foreground px-3 py-2 text-sm font-medium text-background"
          >
            Add task
          </button>
        </div>
      </form>
    </dialog>
  );
}
