import type { Task } from '@todo/shared';

interface TaskChipProps {
  task: Task;
  /** The colour of the task's project; grey for the Inbox. */
  color: string;
  /** Opens the task; left out for the copy that follows the pointer while dragging. */
  onOpen?: () => void;
  showTime?: boolean;
  /** Due before today and not done: the title is shown in red. */
  overdue?: boolean;
}

export const INBOX_COLOR = '#64748b';

/** A task on the calendar: coloured by project, struck through once completed. */
export function TaskChip({
  task,
  color,
  onOpen,
  showTime = false,
  overdue = false,
}: TaskChipProps) {
  const done = task.status === 'done';
  const time = showTime && task.due_time ? task.due_time.slice(0, 5) : null;

  return (
    <button
      type="button"
      onClick={onOpen}
      title={task.title}
      style={{ borderLeftColor: color }}
      className={
        'flex w-full min-w-0 items-baseline gap-1 rounded border border-l-4 border-foreground/15 bg-background px-1.5 py-0.5 text-left text-xs hover:bg-foreground/5 ' +
        (done ? 'opacity-60' : '')
      }
    >
      {time && <span className="shrink-0 tabular-nums opacity-70">{time}</span>}
      <span
        className={
          'truncate ' + (done ? 'line-through' : '') + (overdue ? 'font-medium text-red-600' : '')
        }
      >
        {task.title}
      </span>
      {overdue && <span className="sr-only"> (overdue)</span>}
      {done && <span className="sr-only"> (completed)</span>}
    </button>
  );
}
