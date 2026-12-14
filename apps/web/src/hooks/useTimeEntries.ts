import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { CreateTimeEntryInput, TimeEntry, UpdateTimeEntryInput } from '@todo/shared';
import { apiFetch } from '@/lib/api';
import { OPTIMISTIC_PREFIX } from './useTasks';
import { refreshTimeData, timeEntryKeys } from './useTimer';

const taskEntriesKey = (taskId: string) => [...timeEntryKeys.all, 'task', taskId] as const;

/** The time entries of one task, newest first. */
export function useTaskEntries(taskId: string) {
  return useQuery({
    queryKey: taskEntriesKey(taskId),
    queryFn: () => apiFetch<TimeEntry[]>(`/time-entries?task_id=${taskId}`),
    enabled: !taskId.startsWith(OPTIMISTIC_PREFIX),
  });
}

/**
 * Add, edit and delete for the time entries of one task. Each change shows
 * in the task's entry list (and so in its total) at once and is undone if
 * the save fails.
 */
export function useTimeEntryMutations(taskId: string) {
  const queryClient = useQueryClient();
  const key = taskEntriesKey(taskId);

  async function change(update: (entries: TimeEntry[]) => TimeEntry[]) {
    await queryClient.cancelQueries({ queryKey: key });
    const previous = queryClient.getQueryData<TimeEntry[]>(key);
    if (previous) queryClient.setQueryData<TimeEntry[]>(key, update(previous));
    return { previous };
  }

  const shared = {
    onError: (
      _error: unknown,
      _variables: unknown,
      context: { previous: TimeEntry[] | undefined } | undefined,
    ) => {
      if (context?.previous) queryClient.setQueryData(key, context.previous);
    },
    onSettled: () => refreshTimeData(queryClient),
  };

  const add = useMutation({
    mutationFn: (input: Omit<CreateTimeEntryInput, 'task_id'>) =>
      apiFetch<TimeEntry>('/time-entries', { method: 'POST', body: { ...input, task_id: taskId } }),
    onMutate: (input) => {
      const now = new Date().toISOString();
      const entry: TimeEntry = {
        id: `${OPTIMISTIC_PREFIX}${crypto.randomUUID()}`,
        user_id: '',
        task_id: taskId,
        started_at: now,
        ended_at: now,
        duration_seconds: input.duration_seconds,
        entry_date: input.entry_date,
        kind: 'manual',
        planned_seconds: null,
        created_at: now,
        updated_at: now,
      };
      return change((entries) => [entry, ...entries]);
    },
    ...shared,
  });

  const update = useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: UpdateTimeEntryInput }) =>
      apiFetch<TimeEntry>(`/time-entries/${id}`, { method: 'PATCH', body: patch }),
    onMutate: ({ id, patch }) =>
      change((entries) =>
        entries.map((entry) => (entry.id === id ? { ...entry, ...patch } : entry)),
      ),
    ...shared,
  });

  const remove = useMutation({
    mutationFn: (id: string) => apiFetch<void>(`/time-entries/${id}`, { method: 'DELETE' }),
    onMutate: (id) => change((entries) => entries.filter((entry) => entry.id !== id)),
    ...shared,
  });

  return { add, update, remove };
}
