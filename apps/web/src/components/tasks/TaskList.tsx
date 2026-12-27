'use client';

import { useState, type ReactNode } from 'react';
import type { Task } from '@todo/shared';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { LoadingState } from '@/components/ui/LoadingState';
import { useToast } from '@/components/ui/ToastProvider';
import { useStartFocus } from '@/hooks/useFocus';
import { useLocalToday } from '@/hooks/useLocalToday';
import { useCompleteTask, useUpdateTask } from '@/hooks/useTasks';
import { DeleteTaskDialog } from './DeleteTaskDialog';
import { TaskDetailDialog } from './TaskDetailDialog';
import { TaskRow } from './TaskRow';

interface TaskListProps {
  tasks: Task[] | undefined;
  isLoading: boolean;
  isError: boolean;
  /** The failed request's error, for its message. */
  error?: unknown;
  onRetry: () => void;
  /** Shown when there are no tasks; an empty text shows nothing (a section of a longer page). */
  emptyMessage: string;
  /** The empty state offers a button that opens quick add. */
  offerAdd?: boolean;
  /** Rows offer "Reschedule to today" (used for overdue tasks). */
  canReschedule?: boolean;
  /** Extra details per row, shown after the title. */
  renderMeta?: (task: Task) => ReactNode;
}

export function TaskList({
  tasks,
  isLoading,
  isError,
  error,
  onRetry,
  emptyMessage,
  offerAdd = false,
  canReschedule = false,
  renderMeta,
}: TaskListProps) {
  const today = useLocalToday();
  const [openId, setOpenId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const completeTask = useCompleteTask();
  const updateTask = useUpdateTask();
  const toast = useToast();
  const focus = useStartFocus();

  function setCompleted(task: Task, completed: boolean, offerUndo: boolean) {
    if (!today) return;

    completeTask.mutate(
      { id: task.id, completed, today },
      {
        onSuccess: () => {
          if (!offerUndo) return;
          if (completed && task.recurrence) {
            // No Undo here: the next occurrence already exists, so reopening
            // this one would leave two open copies.
            toast({ message: 'Task completed. The next occurrence has been added.' });
            return;
          }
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

  function setDueDate(task: Task, dueDate: string | null, offerUndo: boolean) {
    updateTask.mutate(
      { id: task.id, patch: { due_date: dueDate } },
      {
        onSuccess: () => {
          if (!offerUndo) return;
          toast({
            message: 'Moved to today.',
            action: { label: 'Undo', onClick: () => setDueDate(task, task.due_date, false) },
          });
        },
        onError: () => toast({ tone: 'error', message: 'Could not reschedule the task.' }),
      },
    );
  }

  function toggleMyDay(task: Task) {
    if (!today) return;
    const planned = task.my_day_date === today;

    updateTask.mutate(
      { id: task.id, patch: { my_day_date: planned ? null : today } },
      {
        onSuccess: () => toast({ message: planned ? 'Removed from My Day.' : 'Added to My Day.' }),
        onError: () => toast({ tone: 'error', message: 'Could not change My Day.' }),
      },
    );
  }

  if (isLoading) return <LoadingState label="Loading tasks…" />;

  if (isError) {
    return <ErrorState message="Could not load your tasks." error={error} onRetry={onRetry} />;
  }

  if (!tasks || tasks.length === 0) {
    return emptyMessage ? <EmptyState message={emptyMessage} offerAdd={offerAdd} /> : null;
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
            meta={renderMeta?.(task)}
            onToggleMyDay={toggleMyDay}
            onFocus={focus.start}
            onReschedule={
              canReschedule && today ? (target) => setDueDate(target, today, true) : undefined
            }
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
