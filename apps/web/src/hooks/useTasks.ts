import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { CreateTaskInput, Task, TaskListView } from '@todo/shared';
import { apiFetch } from '@/lib/api';

export interface TaskListParams {
  view: TaskListView;
  /** The user's local date (`YYYY-MM-DD`); needed for the today view. */
  today?: string;
}

export const taskKeys = {
  all: ['tasks'] as const,
  lists: () => [...taskKeys.all, 'list'] as const,
  list: (params: TaskListParams) =>
    [...taskKeys.lists(), params.view, params.today ?? null] as const,
  detail: (id: string) => [...taskKeys.all, 'detail', id] as const,
};

const OPTIMISTIC_PREFIX = 'optimistic-';

/** True while a task only exists in the cache and has not been saved yet. */
export function isOptimistic(task: Pick<Task, 'id'>): boolean {
  return task.id.startsWith(OPTIMISTIC_PREFIX);
}

function listPath({ view, today }: TaskListParams): string {
  const query = new URLSearchParams({ view });
  if (today) query.set('today', today);
  return `/tasks?${query.toString()}`;
}

function optimisticTask(input: CreateTaskInput): Task {
  const now = new Date().toISOString();
  return {
    id: `${OPTIMISTIC_PREFIX}${crypto.randomUUID()}`,
    user_id: '',
    title: input.title.trim(),
    description: input.description ?? null,
    status: 'todo',
    priority: input.priority ?? 4,
    due_date: input.due_date ?? null,
    due_time: input.due_time ?? null,
    remind_at: null,
    reminded_at: null,
    recurrence: null,
    project_id: input.project_id ?? null,
    parent_id: null,
    position: 0,
    my_day_date: null,
    completed_at: null,
    completed_on: null,
    created_at: now,
    updated_at: now,
  };
}

export function useTasks(params: TaskListParams, options: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: taskKeys.list(params),
    queryFn: () => apiFetch<Task[]>(listPath(params)),
    enabled: options.enabled ?? true,
  });
}

/**
 * Creates a task. When `list` is given the task is added to that list straight
 * away and removed again if the save fails.
 */
export function useCreateTask(list?: TaskListParams) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreateTaskInput) =>
      apiFetch<Task>('/tasks', { method: 'POST', body: input }),
    onMutate: async (input) => {
      if (!list) return undefined;

      const key = taskKeys.list(list);
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<Task[]>(key);
      queryClient.setQueryData<Task[]>(key, (current) => [
        ...(current ?? []),
        optimisticTask(input),
      ]);
      return { key, previous };
    },
    onError: (_error, _input, context) => {
      if (context) queryClient.setQueryData(context.key, context.previous);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: taskKeys.all }),
  });
}
