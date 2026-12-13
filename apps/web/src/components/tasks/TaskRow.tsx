'use client';

import type { Task } from '@todo/shared';
import { isOptimistic } from '@/hooks/useTasks';

interface TaskRowProps {
  task: Task;
}

export function TaskRow({ task }: TaskRowProps) {
  const saving = isOptimistic(task);

  return (
    <li
      aria-busy={saving || undefined}
      className={
        'flex items-center gap-3 border-b border-foreground/10 py-2 text-sm ' +
        (saving ? 'opacity-60' : '')
      }
    >
      <span className="min-w-0 flex-1 break-words">{task.title}</span>
    </li>
  );
}
