'use client';

import { useState } from 'react';
import type { Task } from '@todo/shared';
import { useToast } from '@/components/ui/ToastProvider';
import { useLocalToday } from '@/hooks/useLocalToday';
import { useCompleteTask } from '@/hooks/useTasks';
import { DeleteTaskDialog } from './DeleteTaskDialog';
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
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const completeTask = useCompleteTask();
  const toast = useToast();

  function setCompleted(task: Task, completed: boolean, offerUndo: boolean) {
    if (!today) return;

    completeTask.mutate(
      { id: task.id, completed, today },
      {
        onSuccess: () => {
          if (!offerUndo) return;
          toast({
            message: completed ? 'Task completed.' : 'Task reopened.',
            action: { label: 'Undo', onClick: () => setCompleted(task, !completed, false) },
          });
        },
        onError: () =>
          toast({
            tone: 'error',
            message: completed
              ? 'Could not complete the task. It is back in your list.'
              : 'Could not reopen the task.',
          }),
      },
    );
  }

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
  const deleteTarget = tasks.find((task) => task.id === deleteId);

  return (
    <>
      <ul>
        {tasks.map((task) => (
          <TaskRow
            key={task.id}
            task={task}
            today={today}
            onOpen={(opened) => setOpenId(opened.id)}
            onToggleComplete={(toggled) => setCompleted(toggled, toggled.status !== 'done', true)}
            onDelete={(target) => setDeleteId(target.id)}
          />
        ))}
      </ul>
      {openTask && (
        <TaskDetailDialog
          key={openTask.id}
          task={openTask}
          onClose={() => setOpenId(null)}
          onDelete={() => setDeleteId(openTask.id)}
        />
      )}
      {deleteTarget && (
        <DeleteTaskDialog
          key={deleteTarget.id}
          task={deleteTarget}
          onClose={() => setDeleteId(null)}
        />
      )}
    </>
  );
}
