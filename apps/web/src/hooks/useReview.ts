import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Review, ReviewNote } from '@todo/shared';
import { apiFetch } from '@/lib/api';
import { taskKeys } from './useTasks';

/** Under the task keys: completing a task or tracking time changes the day's review. */
const reviewKey = (date: string | null) => [...taskKeys.all, 'review', date] as const;

export function useReview(date: string | null) {
  return useQuery({
    queryKey: reviewKey(date),
    queryFn: () => apiFetch<Review>(`/reviews/${date}`),
    enabled: date !== null,
  });
}

/** Saves the note of a day (creates it on the first save). */
export function useSaveReviewNote(date: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (note: string) =>
      apiFetch<ReviewNote>(`/reviews/${date}`, { method: 'PUT', body: { note } }),
    // Keep the saved text in the cache, so coming back to this day shows it.
    onSuccess: (saved) =>
      queryClient.setQueryData<Review>(reviewKey(date), (current) =>
        current ? { ...current, note: saved.note, updated_at: saved.updated_at } : current,
      ),
  });
}
