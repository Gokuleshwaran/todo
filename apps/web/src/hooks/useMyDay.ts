import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { MyDay, Task } from '@todo/shared';
import { apiFetch } from '@/lib/api';
import { refreshTaskData, taskKeys } from './useTasks';

/**
 * The plan for the user's local day. It sits under the task keys, so task
 * mutations update it optimistically and refresh it like any task list.
 */
export function useMyDay(today: string | null) {
  return useQuery({
    queryKey: taskKeys.myDay(today),
    queryFn: () => apiFetch<MyDay>(`/my-day?today=${today}`),
    enabled: today !== null,
  });
}

/**
 * Adds tasks to today's plan ("Add" and "Add all" in the suggestions panel).
 * They move from the suggestions to the list at once and move back if the save fails.
 */
export function useAddToMyDay(today: string | null) {
  const queryClient = useQueryClient();
  const key = taskKeys.myDay(today);

  return useMutation({
    mutationFn: (ids: string[]) =>
      Promise.all(
        ids.map((id) =>
          apiFetch<Task>(`/tasks/${id}`, { method: 'PATCH', body: { my_day_date: today } }),
        ),
      ),
    onMutate: async (ids) => {
      await queryClient.cancelQueries({ queryKey: taskKeys.all });
      const previous = queryClient.getQueryData<MyDay>(key);
      if (previous) {
        const added = previous.suggestions
          .filter((suggestion) => ids.includes(suggestion.task.id))
          .map((suggestion) => ({ ...suggestion.task, my_day_date: today }));
        queryClient.setQueryData<MyDay>(key, {
          ...previous,
          tasks: [...previous.tasks, ...added],
          suggestions: previous.suggestions.filter(
            (suggestion) => !ids.includes(suggestion.task.id),
          ),
        });
      }
      return { previous };
    },
    onError: (_error, _ids, context) => {
      if (context?.previous) queryClient.setQueryData(key, context.previous);
    },
    onSettled: () => refreshTaskData(queryClient),
  });
}
