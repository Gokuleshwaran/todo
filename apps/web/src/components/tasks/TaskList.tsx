'use client';

import { useState } from 'react';
import type { Task } from '@todo/shared';
import { useLocalToday } from '@/hooks/useLocalToday';
import { TaskDetailDialog } from './TaskDetailDialog';
import { TaskRow } from './TaskRow';

interface TaskListProps {
  tasks: Task[] | undefined;
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  emptyMessage: string;
}

export function TaskList({ tasks, isLoading, isError, onRetry, emptyMessage }: TaskListProps) {
  const today = useLocalToday();
  const [openId, setOpenId] = useState<string | null>(null);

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

  const openTask = tasks.find((task) => task.id === openId);

  return (
    <>
      <ul>
        {tasks.map((task) => (
          <TaskRow
            key={task.id}
            task={task}
            today={today}
            onOpen={(opened) => setOpenId(opened.id)}
          />
        ))}
      </ul>
      {openTask && (
        <TaskDetailDialog key={openTask.id} task={openTask} onClose={() => setOpenId(null)} />
      )}
    </>
  );
}
