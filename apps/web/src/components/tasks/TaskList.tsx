'use client';

import type { Task } from '@todo/shared';
import { TaskRow } from './TaskRow';

interface TaskListProps {
  tasks: Task[] | undefined;
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  emptyMessage: string;
}

export function TaskList({ tasks, isLoading, isError, onRetry, emptyMessage }: TaskListProps) {
  if (isLoading) {
    return (
      <p role="status" className="py-4 text-sm opacity-70">
        Loading tasks…
      </p>
    );
  }

  if (isError) {
    return (
      <div role="alert" className="flex items-center gap-3 py-4 text-sm text-red-600">
        <span>Could not load your tasks.</span>
        <button type="button" onClick={onRetry} className="underline">
          Try again
        </button>
      </div>
    );
  }

  if (!tasks || tasks.length === 0) {
    return <p className="py-4 text-sm opacity-70">{emptyMessage}</p>;
  }

  return (
    <ul>
      {tasks.map((task) => (
        <TaskRow key={task.id} task={task} />
      ))}
    </ul>
  );
}
