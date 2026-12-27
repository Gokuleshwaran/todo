import { keepPreviousData, useQuery } from '@tanstack/react-query';
import type { Stats } from '@todo/shared';
import { apiFetch } from '@/lib/api';
import { taskKeys } from './useTasks';

/** Under the task keys: completing a task or tracking time changes the numbers. */
const statsKey = (from: string | null, to: string | null, today: string | null) =>
  [...taskKeys.all, 'stats', from, to, today] as const;

/** The browser's time zone, so that "what time of day" means the user's own clock. */
const timeZone = () => encodeURIComponent(Intl.DateTimeFormat().resolvedOptions().timeZone);

/** The dashboard numbers for the days `from`–`to`; `today` is the user's local date. */
export function useStats(from: string | null, to: string | null, today: string | null) {
  return useQuery({
    queryKey: statsKey(from, to, today),
    queryFn: () => apiFetch<Stats>(`/stats?from=${from}&to=${to}&today=${today}&tz=${timeZone()}`),
    enabled: from !== null && to !== null && today !== null,
    // Switching the range keeps the old numbers on screen until the new ones arrive.
    placeholderData: keepPreviousData,
  });
}
