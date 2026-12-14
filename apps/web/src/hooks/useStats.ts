import { keepPreviousData, useQuery } from '@tanstack/react-query';
import type { Stats, StatsPeriod } from '@todo/shared';
import { apiFetch } from '@/lib/api';
import { taskKeys } from './useTasks';

/** Under the task keys: completing a task or tracking time changes the numbers. */
const statsKey = (today: string | null, days: StatsPeriod) =>
  [...taskKeys.all, 'stats', today, days] as const;

/** The dashboard numbers for the `days` days ending on `today`. */
export function useStats(today: string | null, days: StatsPeriod) {
  return useQuery({
    queryKey: statsKey(today, days),
    queryFn: () => apiFetch<Stats>(`/stats?today=${today}&days=${days}`),
    enabled: today !== null,
    // Switching the period keeps the old numbers on screen until the new ones arrive.
    placeholderData: keepPreviousData,
  });
}
