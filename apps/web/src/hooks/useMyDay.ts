import { useQuery } from '@tanstack/react-query';
import type { MyDay } from '@todo/shared';
import { apiFetch } from '@/lib/api';
import { taskKeys } from './useTasks';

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
