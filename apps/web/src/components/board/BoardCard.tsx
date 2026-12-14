import type { ReactNode } from 'react';
import type { ProjectWithCount, Task } from '@todo/shared';
import { DueChip } from '@/components/tasks/DueChip';
import { PriorityFlag } from '@/components/tasks/PriorityFlag';
import { RepeatBadge } from '@/components/tasks/RepeatBadge';

interface BoardCardProps {
  task: Task;
  project: ProjectWithCount | undefined;
  today: string | null;
  /** Opens the task; left out for the copy that follows the pointer while dragging. */
  onOpen?: () => void;
  /** Buttons that move the card without dragging. */
  actions?: ReactNode;
}

/** What a card on the board shows. */
export function BoardCard({ task, project, today, onOpen, actions }: BoardCardProps) {
  const done = task.status === 'done';
  const doneSubtasks = task.subtasks.filter((subtask) => subtask.status === 'done').length;

  return (
    <div className="flex flex-col gap-2 rounded-md border border-foreground/15 bg-background p-3 text-sm shadow-sm">
      <div className="flex items-start gap-2">
        <button
          type="button"
          onClick={onOpen}
          className={
            'min-w-0 flex-1 break-words text-left hover:underline ' +
            (done ? 'line-through opacity-60' : '')
          }
        >
          {task.title}
        </button>
        <PriorityFlag priority={task.priority} />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {project && (
          <span className="inline-flex items-center gap-1 text-xs opacity-80">
            <span
              aria-hidden="true"
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: project.color }}
            />
            {project.name}
          </span>
        )}
        {task.subtasks.length > 0 && (
          <span className="text-xs opacity-70">
            {doneSubtasks}/{task.subtasks.length}
            <span className="sr-only"> subtasks done</span>
          </span>
        )}
        <RepeatBadge rule={task.recurrence} />
        <DueChip dueDate={task.due_date} dueTime={task.due_time} today={today} done={done} />
        {actions && <span className="ml-auto flex gap-1">{actions}</span>}
      </div>
    </div>
  );
}
