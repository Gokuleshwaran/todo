'use client';

import type { Task } from '@todo/shared';
import { isOptimistic } from '@/hooks/useTasks';
import { DueChip } from './DueChip';
import { PriorityFlag } from './PriorityFlag';

interface TaskRowProps {
  task: Task;
  today: string | null;
  onOpen: (task: Task) => void;
}

export function TaskRow({ task, today, onOpen }: TaskRowProps) {
  const saving = isOptimistic(task);

  return (
    <li
      aria-busy={saving || undefined}
      className={
        'flex items-center gap-3 border-b border-foreground/10 py-2 text-sm ' +
        (saving ? 'opacity-60' : '')
      }
    >
      <button
        type="button"
        disabled={saving}
        onClick={() => onOpen(task)}
        className="min-w-0 flex-1 break-words text-left hover:underline disabled:no-underline"
      >
        {task.title}
      </button>
      <PriorityFlag priority={task.priority} />
      <DueChip
        dueDate={task.due_date}
        dueTime={task.due_time}
        today={today}
        done={task.status === 'done'}
      />
    </li>
  );
}
