'use client';

import { useEffect, useRef } from 'react';
import type { Task } from '@todo/shared';
import { useToast } from '@/components/ui/ToastProvider';
import { useDeleteTask, useTask } from '@/hooks/useTasks';

interface DeleteTaskDialogProps {
  task: Task;
  onClose: () => void;
}

/** Asks before deleting a task, and says so when subtasks would go with it. */
export function DeleteTaskDialog({ task, onClose }: DeleteTaskDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const detail = useTask(task.id);
  const deleteTask = useDeleteTask();
  const toast = useToast();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  function close() {
    dialogRef.current?.close();
  }

  function handleDelete() {
    deleteTask.mutate(task.id, {
      onError: () =>
        toast({ tone: 'error', message: 'Could not delete the task. It is back in your list.' }),
    });
    close();
  }

  const subtasks = detail.data?.subtask_count ?? 0;

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      aria-labelledby="delete-task-title"
      aria-describedby="delete-task-description"
      className="m-auto w-full max-w-sm rounded-lg border border-foreground/20 bg-background p-6 text-foreground backdrop:bg-black/40"
    >
      <div className="flex flex-col gap-4">
        <h2 id="delete-task-title" className="text-lg font-semibold">
          Delete this task?
        </h2>
        <p id="delete-task-description" className="text-sm">
          <span className="font-medium break-words">“{task.title}”</span> will be deleted
          {subtasks > 0 && (
            <>
              {' '}
              together with its {subtasks} {subtasks === 1 ? 'subtask' : 'subtasks'}
            </>
          )}
          . This cannot be undone.
        </p>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            autoFocus
            onClick={close}
            className="rounded-md border border-foreground/20 px-3 py-2 text-sm"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleDelete}
            // Wait for the subtask count so the warning is complete before deleting.
            disabled={detail.isPending}
            className="rounded-md bg-red-600 px-3 py-2 text-sm font-medium text-white disabled:opacity-60"
          >
            Delete
          </button>
        </div>
      </div>
    </dialog>
  );
}
