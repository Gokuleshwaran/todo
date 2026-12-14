import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import type { RunningEntry, TimeEntry } from '@todo/shared';
import { apiFetch } from '@/lib/api';
import { BREAK_ENDS_KEY } from '@/lib/pomodoro';
import { setStoredValue } from './useStoredValue';
import { taskKeys } from './useTasks';

export const timeEntryKeys = {
  all: ['time-entries'] as const,
  running: () => [...timeEntryKeys.all, 'running'] as const,
  day: (date: string | null) => [...timeEntryKeys.all, 'day', date] as const,
};

/** Tracked time shows on tasks, in My Day and in the review, so those are refreshed too. */
export function refreshTimeData(queryClient: QueryClient): Promise<unknown> {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: timeEntryKeys.all }),
    queryClient.invalidateQueries({ queryKey: taskKeys.all }),
  ]);
}

/**
 * The running timer, or null. It lives on the server, so it survives a
 * reload and is the same in every tab; elapsed time is worked out from its
 * `started_at`, never counted in the browser.
 */
export function useRunningTimer() {
  return useQuery({
    queryKey: timeEntryKeys.running(),
    queryFn: () => apiFetch<RunningEntry | null>('/time-entries/running'),
    // Picks up a timer started or stopped in another tab.
    refetchInterval: 60_000,
  });
}

export interface StartTimerVariables {
  task_id: string;
  /** Shown in the timer widget until the server answers. */
  title: string;
  /** The user's local date. */
  today: string;
  /** A focus session of this many seconds, instead of an open-ended timer. */
  focusSeconds?: number;
}

/** Every time entry of one day; used for the Pomodoros-today count on tasks. */
export function useDayEntries(date: string | null) {
  return useQuery({
    queryKey: timeEntryKeys.day(date),
    queryFn: () => apiFetch<TimeEntry[]>(`/time-entries?date=${date}`),
    enabled: date !== null,
    staleTime: 30_000,
  });
}

/** Starts a timer on a task; the server stops any timer that was running. */
export function useStartTimer() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ task_id, today, focusSeconds }: StartTimerVariables) =>
      apiFetch<RunningEntry>('/time-entries/start', {
        method: 'POST',
        body: focusSeconds
          ? { task_id, today, kind: 'pomodoro', planned_seconds: focusSeconds }
          : { task_id, today },
      }),
    onMutate: async ({ task_id, title, today, focusSeconds }) => {
      // Starting work ends a break.
      setStoredValue(BREAK_ENDS_KEY, '');
      await queryClient.cancelQueries({ queryKey: timeEntryKeys.running() });
      const previous = queryClient.getQueryData<RunningEntry | null>(timeEntryKeys.running());
      const now = new Date().toISOString();
      queryClient.setQueryData<RunningEntry | null>(timeEntryKeys.running(), {
        id: 'optimistic',
        user_id: '',
        task_id,
        task_title: title,
        started_at: now,
        ended_at: null,
        duration_seconds: null,
        entry_date: today,
        kind: focusSeconds ? 'pomodoro' : 'timer',
        planned_seconds: focusSeconds ?? null,
        created_at: now,
        updated_at: now,
      });
      return { previous };
    },
    onSuccess: (entry) => queryClient.setQueryData(timeEntryKeys.running(), entry),
    onError: (_error, _variables, context) =>
      queryClient.setQueryData(timeEntryKeys.running(), context?.previous ?? null),
    onSettled: () => refreshTimeData(queryClient),
  });
}

/** Stops the running timer, which saves it as a time entry. */
export function useStopTimer() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => apiFetch<TimeEntry | null>('/time-entries/stop', { method: 'POST' }),
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: timeEntryKeys.running() });
      const previous = queryClient.getQueryData<RunningEntry | null>(timeEntryKeys.running());
      queryClient.setQueryData<RunningEntry | null>(timeEntryKeys.running(), null);
      return { previous };
    },
    onError: (_error, _variables, context) =>
      queryClient.setQueryData(timeEntryKeys.running(), context?.previous ?? null),
    onSettled: () => refreshTimeData(queryClient),
  });
}
