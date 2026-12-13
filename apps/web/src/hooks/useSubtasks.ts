import { useMutation, useQueryClient, type QueryClient } from '@tanstack/react-query';
import type { Subtask, Task } from '@todo/shared';
import { apiFetch } from '@/lib/api';
import {
  changeLists,
  OPTIMISTIC_PREFIX,
  refreshTaskData,
  restoreLists,
  type ListSnapshot,
} from './useTasks';

/** Changes the subtasks of one parent in every cached list; returns what was there, for rollback. */
function changeSubtasks(
  queryClient: QueryClient,
  parentId: string,
  change: (subtasks: Subtask[]) => Subtask[],
): ListSnapshot {
  return changeLists(queryClient, (tasks) =>
    tasks.map((task) =>
      task.id === parentId ? { ...task, subtasks: change(task.subtasks) } : task,
    ),
  );
}

const byPosition = (a: Subtask, b: Subtask) => a.position - b.position;

/**
 * The subtask mutations of one parent task. Each shows its result at once in
 * the parent's subtask list and progress, and is undone if the save fails.
 */
export function useSubtasks(parentId: string) {
  const queryClient = useQueryClient();

  const shared = {
    onError: (_error: unknown, _variables: unknown, snapshot: ListSnapshot | undefined) =>
      restoreLists(queryClient, snapshot),
    onSettled: () => refreshTaskData(queryClient),
  };

  const add = useMutation({
    mutationFn: (title: string) =>
      apiFetch<Task>(`/tasks/${parentId}/subtasks`, { method: 'POST', body: { title } }),
    onMutate: async (title) => {
      await queryClient.cancelQueries({ queryKey: ['tasks'] });
      return changeSubtasks(queryClient, parentId, (subtasks) => [
        ...subtasks,
        {
          id: `${OPTIMISTIC_PREFIX}${crypto.randomUUID()}`,
          title,
          status: 'todo',
          position: Math.max(0, ...subtasks.map((subtask) => subtask.position)) + 1,
        },
      ]);
    },
    ...shared,
  });

  /** Rename (title) or reorder (position). */
  const update = useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: { title?: string; position?: number } }) =>
      apiFetch<Task>(`/tasks/${id}`, { method: 'PATCH', body: patch }),
    onMutate: async ({ id, patch }) => {
      await queryClient.cancelQueries({ queryKey: ['tasks'] });
      return changeSubtasks(queryClient, parentId, (subtasks) =>
        subtasks
          .map((subtask) => (subtask.id === id ? { ...subtask, ...patch } : subtask))
          .sort(byPosition),
      );
    },
    ...shared,
  });

  const setDone = useMutation({
    mutationFn: ({ id, completed, today }: { id: string; completed: boolean; today: string }) =>
      apiFetch<Task>(`/tasks/${id}/complete`, { method: 'PATCH', body: { completed, today } }),
    onMutate: async ({ id, completed }) => {
      await queryClient.cancelQueries({ queryKey: ['tasks'] });
      return changeSubtasks(queryClient, parentId, (subtasks) =>
        subtasks.map((subtask) =>
          subtask.id === id ? { ...subtask, status: completed ? 'done' : 'todo' } : subtask,
        ),
      );
    },
    ...shared,
  });

  const remove = useMutation({
    mutationFn: (id: string) => apiFetch<void>(`/tasks/${id}`, { method: 'DELETE' }),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: ['tasks'] });
      return changeSubtasks(queryClient, parentId, (subtasks) =>
        subtasks.filter((subtask) => subtask.id !== id),
      );
    },
    ...shared,
  });

  return { add, update, setDone, remove };
}
