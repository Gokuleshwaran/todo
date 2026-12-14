'use client';

import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import type { ProjectWithCount, Task, TaskStatus } from '@todo/shared';
import { STATUS_LABELS } from '@/lib/board';
import { SortableCard } from './SortableCard';

interface BoardColumnProps {
  status: TaskStatus;
  tasks: Task[];
  projects: Map<string, ProjectWithCount>;
  today: string | null;
  onOpen: (task: Task) => void;
  onMoveTo: (task: Task, status: TaskStatus) => void;
}

const EMPTY_TEXT: Record<TaskStatus, string> = {
  todo: 'Nothing to do.',
  in_progress: 'Nothing in progress.',
  done: 'Nothing completed in the last 7 days.',
};

/** One column of the board. The whole column is a drop target, so an empty one can take a card. */
export function BoardColumn({
  status,
  tasks,
  projects,
  today,
  onOpen,
  onMoveTo,
}: BoardColumnProps) {
  const { setNodeRef, isOver } = useDroppable({ id: status });
  const headingId = `board-column-${status}`;

  return (
    <section
      aria-labelledby={headingId}
      className={
        'flex min-h-40 w-[85vw] max-w-72 shrink-0 snap-start flex-col gap-3 rounded-lg border p-3 ' +
        (isOver ? 'border-foreground/50 bg-foreground/10' : 'border-foreground/10 bg-foreground/5')
      }
    >
      <h2 id={headingId} className="text-sm font-semibold">
        {STATUS_LABELS[status]} <span className="font-normal opacity-60">({tasks.length})</span>
      </h2>
      <SortableContext items={tasks.map((task) => task.id)} strategy={verticalListSortingStrategy}>
        <ul ref={setNodeRef} className="flex min-h-16 flex-1 flex-col gap-2">
          {tasks.map((task) => (
            <SortableCard
              key={task.id}
              task={task}
              project={task.project_id ? projects.get(task.project_id) : undefined}
              today={today}
              onOpen={onOpen}
              onMoveTo={onMoveTo}
            />
          ))}
          {tasks.length === 0 && <li className="text-xs opacity-60">{EMPTY_TEXT[status]}</li>}
        </ul>
      </SortableContext>
    </section>
  );
}
