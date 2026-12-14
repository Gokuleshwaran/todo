import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
  type InfiniteData,
  type QueryKey,
} from '@tanstack/react-query';
import { COMPLETED_PAGE_SIZE } from '@todo/shared';
import type {
  CompleteTaskInput,
  CreateTaskInput,
  MyDay,
  Task,
  TaskCounts,
  TaskDetail,
  TaskListView,
  UpdateTaskInput,
} from '@todo/shared';
import { apiFetch } from '@/lib/api';
import { hasSearchFilters, searchApiQuery, type SearchFilters } from '@/lib/searchFilters';

export interface TaskListParams {
  view: TaskListView;
  /** The user's local date (`YYYY-MM-DD`); needed for the today view. */
  today?: string;
  /** Needed for the project view; a filter on the board. */
  project_id?: string;
  /** Calendar range: due on or after / on or before these dates. */
  from?: string;
  to?: string;
}

export const taskKeys = {
  all: ['tasks'] as const,
  lists: () => [...taskKeys.all, 'list'] as const,
  list: (params: TaskListParams) =>
    [
      ...taskKeys.lists(),
      params.view,
      params.today ?? null,
      params.project_id ?? null,
      params.from ?? null,
      params.to ?? null,
    ] as const,
  detail: (id: string) => [...taskKeys.all, 'detail', id] as const,
  counts: (today: string | null) => [...taskKeys.all, 'counts', today] as const,
  completed: () => [...taskKeys.all, 'completed'] as const,
  search: (query: string) => [...taskKeys.all, 'search', query] as const,
  myDays: () => [...taskKeys.all, 'day'] as const,
  /** Shaped like a list key: the view at index 2, the day at index 3. */
  myDay: (today: string | null) => [...taskKeys.myDays(), 'my-day', today] as const,
};

/**
 * Task changes also move the per-project counts in the sidebar, and
 * completing a task stops its timer.
 */
export function refreshTaskData(queryClient: QueryClient): Promise<unknown> {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: taskKeys.all }),
    queryClient.invalidateQueries({ queryKey: ['time-entries'] }),
    queryClient.invalidateQueries({ queryKey: ['projects'] }),
  ]);
}

export const OPTIMISTIC_PREFIX = 'optimistic-';

/** True while a task only exists in the cache and has not been saved yet. */
export function isOptimistic(task: Pick<Task, 'id'>): boolean {
  return task.id.startsWith(OPTIMISTIC_PREFIX);
}

function listPath({ view, today, project_id, from, to }: TaskListParams): string {
  const query = new URLSearchParams({ view });
  if (today) query.set('today', today);
  if (project_id) query.set('project_id', project_id);
  if (from) query.set('from', from);
  if (to) query.set('to', to);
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
    my_day_date: input.my_day_date ?? null,
    completed_at: null,
    completed_on: null,
    tag_ids: input.tag_ids ?? [],
    subtasks: [],
    tracked_seconds: 0,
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
      await queryClient.cancelQueries({ queryKey: taskKeys.all });

      const task = optimisticTask(input);
      const target = list ? JSON.stringify(taskKeys.list(list)) : null;
      return changeLists(queryClient, (tasks, key) => {
        // A task planned for a day also shows up in that day's My Day.
        const inMyDay =
          key[2] === 'my-day' && Boolean(task.my_day_date) && key[3] === task.my_day_date;
        return JSON.stringify(key) === target || inMyDay ? [...tasks, task] : tasks;
      });
    },
    onError: (_error, _input, snapshot) => restoreLists(queryClient, snapshot),
    onSettled: () => refreshTaskData(queryClient),
  });
}

export type ListSnapshot = [QueryKey, unknown][];

/**
 * Applies `change` to every cached task list (My Day's tasks included) and
 * returns what was there, for rollback.
 */
export function changeLists(
  queryClient: QueryClient,
  change: (tasks: Task[], key: QueryKey) => Task[],
): ListSnapshot {
  const snapshot: ListSnapshot = [];
  for (const [key, tasks] of queryClient.getQueriesData<Task[]>({ queryKey: taskKeys.lists() })) {
    snapshot.push([key, tasks]);
    if (tasks) queryClient.setQueryData<Task[]>(key, change(tasks, key));
  }
  for (const [key, day] of queryClient.getQueriesData<MyDay>({ queryKey: taskKeys.myDays() })) {
    snapshot.push([key, day]);
    if (day) queryClient.setQueryData<MyDay>(key, { ...day, tasks: change(day.tasks, key) });
  }
  return snapshot;
}

export function restoreLists(queryClient: QueryClient, snapshot: ListSnapshot | undefined): void {
  for (const [key, data] of snapshot ?? []) {
    queryClient.setQueryData(key, data);
  }
}

/** Whether a task still fits the rule of a list: its project, or its day in My Day. */
function belongsInList(task: Task, key: QueryKey): boolean {
  const [, , view, day, projectId] = key;
  if (view === 'my-day') return task.my_day_date === day;
  if (view === 'inbox') return task.project_id === null;
  if (view === 'project') return task.project_id === projectId;
  // The board can be narrowed to one project.
  if (view === 'board' && projectId) return task.project_id === projectId;
  return true;
}

/** Views that keep showing a task after it is completed (struck through or in a Done column). */
function showsDoneTasks(key: QueryKey): boolean {
  return key[2] === 'board' || key[2] === 'calendar' || key[2] === 'my-day';
}

/** Sidebar badge numbers; refreshed whenever a task changes. */
export function useTaskCounts(today: string | null) {
  return useQuery({
    queryKey: taskKeys.counts(today),
    queryFn: () => apiFetch<TaskCounts>(`/tasks/counts?today=${today}`),
    enabled: today !== null,
  });
}

type CompletedPages = InfiniteData<Task[], string | null>;

/**
 * Finished tasks, newest first, a page at a time. The cursor for the next
 * page is the completion time of the last task already loaded.
 */
export function useCompletedTasks() {
  return useInfiniteQuery({
    queryKey: taskKeys.completed(),
    initialPageParam: null as string | null,
    queryFn: ({ pageParam }) => {
      const query = new URLSearchParams({ view: 'completed', limit: String(COMPLETED_PAGE_SIZE) });
      if (pageParam) query.set('before', pageParam);
      return apiFetch<Task[]>(`/tasks?${query.toString()}`);
    },
    // A full page means there may be older tasks.
    getNextPageParam: (lastPage) =>
      lastPage.length === COMPLETED_PAGE_SIZE ? (lastPage.at(-1)?.completed_at ?? null) : null,
  });
}

/** Tasks matching the search page's filters. Nothing is fetched until a filter is set. */
export function useTaskSearch(filters: SearchFilters) {
  const query = searchApiQuery(filters);
  return useQuery({
    queryKey: taskKeys.search(query),
    queryFn: () => apiFetch<Task[]>(`/tasks?${query}`),
    enabled: hasSearchFilters(filters),
    // Keep showing the previous results while the next search loads.
    placeholderData: (previous) => previous,
  });
}

export function useTask(id: string | null) {
  return useQuery({
    queryKey: taskKeys.detail(id ?? ''),
    queryFn: () => apiFetch<TaskDetail>(`/tasks/${id}`),
    enabled: id !== null && !id.startsWith(OPTIMISTIC_PREFIX),
  });
}

/** Saves edits to a task. Lists show the change at once and are restored if the save fails. */
export function useUpdateTask() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: UpdateTaskInput }) =>
      apiFetch<Task>(`/tasks/${id}`, { method: 'PATCH', body: patch }),
    onMutate: async ({ id, patch }) => {
      await queryClient.cancelQueries({ queryKey: taskKeys.all });

      const optimistic: Partial<Task> = { ...patch };
      if (patch.due_date === null) optimistic.due_time = null;

      return changeLists(queryClient, (tasks, key) =>
        tasks
          .map((task) => (task.id === id ? { ...task, ...optimistic } : task))
          // A task that changed project leaves the Inbox or the project list it was in.
          .filter((task) => task.id !== id || belongsInList(task, key)),
      );
    },
    onError: (_error, _variables, snapshot) => restoreLists(queryClient, snapshot),
    onSettled: () => refreshTaskData(queryClient),
  });
}

/**
 * Completes or reopens a task. Either way the task leaves the list it is
 * shown in straight away (the board and calendar show it as done instead),
 * and comes back if the save fails.
 */
export function useCompleteTask() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, ...body }: CompleteTaskInput & { id: string }) =>
      apiFetch<Task>(`/tasks/${id}/complete`, { method: 'PATCH', body }),
    onMutate: async ({ id, completed }) => {
      await queryClient.cancelQueries({ queryKey: taskKeys.all });
      const lists = changeLists(queryClient, (tasks, key) =>
        showsDoneTasks(key)
          ? tasks.map((task) =>
              task.id === id ? { ...task, status: completed ? 'done' : 'todo' } : task,
            )
          : tasks.filter((task) => task.id !== id),
      );

      // The Completed view is paged, so it is kept in its own cache entry.
      const completedPages = queryClient.getQueryData<CompletedPages>(taskKeys.completed());
      if (completedPages) {
        queryClient.setQueryData<CompletedPages>(taskKeys.completed(), {
          ...completedPages,
          pages: completedPages.pages.map((page) => page.filter((task) => task.id !== id)),
        });
      }
      return { lists, completed: completedPages };
    },
    onError: (_error, _variables, context) => {
      restoreLists(queryClient, context?.lists);
      if (context?.completed) {
        queryClient.setQueryData(taskKeys.completed(), context.completed);
      }
    },
    onSettled: () => refreshTaskData(queryClient),
  });
}

/** Deletes a task. It disappears from every list at once and returns if the delete fails. */
export function useDeleteTask() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => apiFetch<void>(`/tasks/${id}`, { method: 'DELETE' }),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: taskKeys.all });
      return changeLists(queryClient, (tasks) =>
        tasks.filter((task) => task.id !== id && task.parent_id !== id),
      );
    },
    onError: (_error, _id, snapshot) => restoreLists(queryClient, snapshot),
    onSuccess: (_data, id) => queryClient.removeQueries({ queryKey: taskKeys.detail(id) }),
    onSettled: () => refreshTaskData(queryClient),
  });
}
