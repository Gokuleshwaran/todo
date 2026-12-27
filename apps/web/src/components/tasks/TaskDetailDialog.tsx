'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  TASK_TITLE_MAX_LENGTH,
  updateTaskSchema,
  type Recurrence,
  type Task,
  type UpdateTaskInput,
} from '@todo/shared';
import { useToast } from '@/components/ui/ToastProvider';
import { useLocalToday } from '@/hooks/useLocalToday';
import { useUpdateTask } from '@/hooks/useTasks';
import { ProjectSelect } from '@/components/projects/ProjectSelect';
import { TagPicker } from '@/components/tags/TagPicker';
import { FocusButton } from '@/components/timer/FocusButton';
import { TimerButton } from '@/components/timer/TimerButton';
import { TimeEntriesSection } from '@/components/timer/TimeEntriesSection';
import { localToday } from '@/lib/dates';
import { fromLocalInput, toLocalInput } from '@/lib/reminders';
import { PRIORITY_OPTIONS } from './PriorityFlag';
import { RemindControl } from './RemindControl';
import { RepeatControl } from './RepeatControl';
import { SubtaskList } from './SubtaskList';

interface TaskDetailDialogProps {
  task: Task;
  onClose: () => void;
  /** Asked for from inside the dialog; the caller shows the confirmation. */
  onDelete: () => void;
}

/** Compares rules by what the user can set; month_day is filled in by the API. */
function ruleKey(rule: Recurrence | null): string {
  if (!rule) return '';
  return `${rule.freq}:${rule.interval}:${(rule.weekdays ?? []).join(',')}`;
}

const fieldClass =
  'w-full rounded-md border border-foreground/20 bg-transparent px-3 py-2 text-sm outline-none ' +
  'focus:border-foreground/60 disabled:opacity-50';

/**
 * Edit dialog for one task. It is a native modal <dialog>, so Esc closes it,
 * focus stays inside it and every control is reachable by keyboard.
 */
export function TaskDetailDialog({ task, onClose, onDelete }: TaskDetailDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const updateTask = useUpdateTask();
  const toast = useToast();

  const [title, setTitle] = useState(task.title);
  const [description, setDescription] = useState(task.description ?? '');
  const [dueDate, setDueDate] = useState(task.due_date ?? '');
  const [dueTime, setDueTime] = useState(task.due_time?.slice(0, 5) ?? '');
  const [priority, setPriority] = useState(task.priority);
  const [projectId, setProjectId] = useState(task.project_id ?? '');
  const [tagIds, setTagIds] = useState(task.tag_ids);
  const [recurrence, setRecurrence] = useState<Recurrence | null>(task.recurrence);
  const savedReminder = task.remind_at ? toLocalInput(task.remind_at) : '';
  const [remindAt, setRemindAt] = useState(savedReminder);
  const today = useLocalToday();
  const plannedToday = today !== null && task.my_day_date === today;
  const [inMyDay, setInMyDay] = useState(plannedToday);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  function close() {
    dialogRef.current?.close();
  }

  function changeRecurrence(rule: Recurrence | null) {
    setRecurrence(rule);
    // A repeating task needs a date to count from; default to today.
    if (rule && !dueDate) setDueDate(localToday());
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    // Only send what changed.
    const patch: UpdateTaskInput = {};
    if (title.trim() !== task.title) patch.title = title;
    if (description.trim() !== (task.description ?? '')) patch.description = description;
    if (dueDate !== (task.due_date ?? '')) patch.due_date = dueDate || null;
    if (dueTime !== (task.due_time?.slice(0, 5) ?? '')) patch.due_time = dueTime || null;
    if (priority !== task.priority) patch.priority = priority;
    if (projectId !== (task.project_id ?? '')) patch.project_id = projectId || null;
    const sameTags =
      tagIds.length === task.tag_ids.length && tagIds.every((id) => task.tag_ids.includes(id));
    if (!sameTags) patch.tag_ids = tagIds;
    if (ruleKey(recurrence) !== ruleKey(task.recurrence)) patch.recurrence = recurrence;
    if (remindAt !== savedReminder) patch.remind_at = remindAt ? fromLocalInput(remindAt) : null;
    if (today && inMyDay !== plannedToday) patch.my_day_date = inMyDay ? today : null;
    // Clearing the due date also clears the due time.
    if (!dueDate && task.due_time) patch.due_time = null;

    if (Object.keys(patch).length === 0) {
      close();
      return;
    }

    const parsed = updateTaskSchema.safeParse(patch);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Check the fields and try again.');
      return;
    }

    updateTask.mutate(
      { id: task.id, patch },
      {
        onError: () =>
          toast({ tone: 'error', message: 'Could not save the task. Your changes were undone.' }),
      },
    );
    close();
  }

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      aria-labelledby="task-dialog-title"
      // A full-screen sheet on phones.
      className="m-auto w-full max-w-lg rounded-lg border border-foreground/20 bg-background p-0 text-foreground backdrop:bg-black/40 max-sm:m-0 max-sm:h-dvh max-sm:max-h-none max-sm:w-screen max-sm:max-w-none max-sm:rounded-none max-sm:border-0"
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4 p-6">
        <h2 id="task-dialog-title" className="text-lg font-semibold">
          Edit task
        </h2>

        <div className="flex flex-col gap-1">
          <label htmlFor="task-title" className="text-sm font-medium">
            Title
          </label>
          <input
            id="task-title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            maxLength={TASK_TITLE_MAX_LENGTH}
            required
            autoFocus
            className={fieldClass}
          />
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="task-description" className="text-sm font-medium">
            Description
          </label>
          <textarea
            id="task-description"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            rows={4}
            className={fieldClass}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1">
            <label htmlFor="task-due-date" className="text-sm font-medium">
              Due date
            </label>
            <input
              id="task-due-date"
              type="date"
              value={dueDate}
              onChange={(event) => {
                setDueDate(event.target.value);
                if (!event.target.value) {
                  // Without a date there is no time and nothing to repeat from.
                  setDueTime('');
                  setRecurrence(null);
                }
              }}
              className={fieldClass}
            />
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="task-due-time" className="text-sm font-medium">
              Due time
            </label>
            <input
              id="task-due-time"
              type="time"
              value={dueTime}
              onChange={(event) => setDueTime(event.target.value)}
              disabled={!dueDate}
              aria-describedby="task-due-time-hint"
              className={fieldClass}
            />
            <p id="task-due-time-hint" className="text-xs opacity-60">
              Optional. Needs a due date.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1">
            <label htmlFor="task-priority" className="text-sm font-medium">
              Priority
            </label>
            <select
              id="task-priority"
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
          <div className="flex flex-col gap-1">
            <label htmlFor="task-project" className="text-sm font-medium">
              Project
            </label>
            <ProjectSelect
              id="task-project"
              value={projectId}
              onChange={setProjectId}
              className={fieldClass}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-sm">
          {task.status !== 'done' && <TimerButton task={task} withLabel />}
          {task.status !== 'done' && <FocusButton task={task} />}
        </div>

        <label className="flex cursor-pointer items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={inMyDay}
            disabled={today === null}
            onChange={(event) => setInMyDay(event.target.checked)}
            className="h-4 w-4"
          />
          In My Day (planned for today)
        </label>

        <RemindControl
          value={remindAt}
          onChange={setRemindAt}
          dueDate={dueDate}
          dueTime={dueTime}
        />

        <RepeatControl value={recurrence} onChange={changeRecurrence} />

        <SubtaskList parentId={task.id} subtasks={task.subtasks} />

        <TimeEntriesSection task={task} />

        <TagPicker value={tagIds} onChange={setTagIds} />

        {error && (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        )}

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={() => {
              onDelete();
              close();
            }}
            className="mr-auto rounded-md border border-red-500/50 px-3 py-2 text-sm text-danger"
          >
            Delete
          </button>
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
            Save
          </button>
        </div>
      </form>
    </dialog>
  );
}
