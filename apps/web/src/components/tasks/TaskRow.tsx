'use client';

import type { ReactNode } from 'react';
import type { Task } from '@todo/shared';
import { useIsSelectedTask } from '@/hooks/useSelectedTask';
import { isOptimistic } from '@/hooks/useTasks';
import { TASK_ROW_ATTRIBUTE } from '@/lib/listSelection';
import { TaskTags } from '@/components/tags/TaskTags';
import { PomodoroCount } from '@/components/timer/PomodoroCount';
import { TimerButton } from '@/components/timer/TimerButton';
import { TrackedTime } from '@/components/timer/TrackedTime';
import { DueChip } from './DueChip';
import { MyDayBadge } from './MyDayBadge';
import { PriorityFlag } from './PriorityFlag';
import { RepeatBadge } from './RepeatBadge';
import { TaskRowMenu } from './TaskRowMenu';

interface TaskRowProps {
  task: Task;
  today: string | null;
  onOpen: (task: Task) => void;
  onToggleComplete: (task: Task) => void;
  onDelete: (task: Task) => void;
  /** When given, the row offers to move the task's due date to today. */
  onReschedule?: (task: Task) => void;
  /** Adds the task to today's My Day, or takes it out. */
  onToggleMyDay?: (task: Task) => void;
  /** Starts a focus (Pomodoro) session on the task. */
  onFocus?: (task: Task) => void;
  /** Extra details shown after the title, such as the project and completion time. */
  meta?: ReactNode;
}

export function TaskRow({
  task,
  today,
  onOpen,
  onToggleComplete,
  onDelete,
  onReschedule,
  onToggleMyDay,
  onFocus,
  meta,
}: TaskRowProps) {
  const inMyDay = today !== null && task.my_day_date === today;
  const saving = isOptimistic(task);
  const done = task.status === 'done';
  // Picked with j / k or the arrow keys.
  const selected = useIsSelectedTask(task.id);

  return (
    <li
      aria-busy={saving || undefined}
      aria-current={selected || undefined}
      {...{ [TASK_ROW_ATTRIBUTE]: task.id }}
      className={
        'flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-foreground/10 py-2 text-sm ' +
        (saving ? 'opacity-60 ' : '') +
        (selected
          ? 'bg-foreground/5 outline outline-2 -outline-offset-2 outline-foreground/60'
          : '')
      }
    >
      {/* The label widens the checkbox's touch target. */}
      <label className="tap flex shrink-0 items-center justify-center">
        <input
          type="checkbox"
          checked={done}
          // Completing needs the user's local date, which is unknown until the page has loaded.
          disabled={saving || today === null}
          onChange={() => onToggleComplete(task)}
          aria-label={done ? `Reopen "${task.title}"` : `Complete "${task.title}"`}
          className="h-4 w-4 shrink-0"
        />
      </label>
      <button
        type="button"
        disabled={saving}
        onClick={() => onOpen(task)}
        data-task-open
        className={
          'min-w-[8rem] flex-1 break-words text-left hover:underline disabled:no-underline ' +
          (done ? 'line-through opacity-60' : '')
        }
      >
        {task.title}
      </button>
      {task.subtasks.length > 0 && (
        <span className="shrink-0 text-xs opacity-70">
          {task.subtasks.filter((subtask) => subtask.status === 'done').length}/
          {task.subtasks.length}
          <span className="sr-only"> subtasks done</span>
        </span>
      )}
      {meta}
      <PomodoroCount taskId={task.id} />
      <TrackedTime seconds={task.tracked_seconds} />
      {inMyDay && <MyDayBadge />}
      <RepeatBadge rule={task.recurrence} />
      <TaskTags tagIds={task.tag_ids} />
      <PriorityFlag priority={task.priority} />
      <DueChip dueDate={task.due_date} dueTime={task.due_time} today={today} done={done} />
      {onReschedule && (
        <button
          type="button"
          disabled={saving}
          onClick={() => onReschedule(task)}
          aria-label={`Reschedule "${task.title}" to today`}
          className="shrink-0 rounded-md border border-foreground/20 px-2 py-0.5 text-xs hover:bg-foreground/5"
        >
          Reschedule to today
        </button>
      )}
      {!saving && !done && <TimerButton task={task} />}
      <TaskRowMenu
        taskTitle={task.title}
        disabled={saving}
        onEdit={() => onOpen(task)}
        onDelete={() => onDelete(task)}
        onFocus={onFocus && !done ? () => onFocus(task) : undefined}
        myDay={
          onToggleMyDay && today
            ? { planned: inMyDay, onToggle: () => onToggleMyDay(task) }
            : undefined
        }
      />
    </li>
  );
}
