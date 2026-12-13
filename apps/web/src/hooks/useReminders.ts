import { useMutation, useQuery } from '@tanstack/react-query';
import type { Reminder, ReminderAck } from '@todo/shared';
import { apiFetch } from '@/lib/api';

/** How often an open tab asks for reminders that have come due. */
const POLL_INTERVAL = 60_000;

/** Reminders whose time has come. Polled every minute while a tab is open, also in the background. */
export function useDueReminders() {
  return useQuery({
    queryKey: ['reminders', 'due'],
    queryFn: () =>
      apiFetch<Reminder[]>(`/reminders/due?now=${encodeURIComponent(new Date().toISOString())}`),
    refetchInterval: POLL_INTERVAL,
    refetchIntervalInBackground: true,
  });
}

/** Claims a reminder. Only the tab that gets `acknowledged: true` shows it. */
export function useAcknowledgeReminder() {
  return useMutation({
    mutationFn: (taskId: string) =>
      apiFetch<ReminderAck>(`/reminders/${taskId}/ack`, { method: 'POST' }),
  });
}
