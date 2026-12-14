'use client';

import { useEffect, useRef } from 'react';
import { useOpenTask } from '@/components/tasks/TaskOpenerProvider';
import { useToast } from '@/components/ui/ToastProvider';
import { useAcknowledgeReminder, useDueReminders } from '@/hooks/useReminders';
import { showNotification } from '@/lib/notify';

/**
 * Shows task reminders while the app is open. It renders nothing.
 *
 * Each due reminder is first claimed on the server; only the tab whose claim
 * succeeds shows it, so a reminder appears once however many tabs are open.
 * When notifications are blocked, the reminder is a toast in the app.
 */
export function ReminderWatcher() {
  const due = useDueReminders();
  const { mutateAsync: acknowledge } = useAcknowledgeReminder();
  const openTask = useOpenTask();
  const toast = useToast();
  /** Reminders this tab has already tried to claim, by task id and time. */
  const claimed = useRef(new Set<string>());

  useEffect(() => {
    for (const reminder of due.data ?? []) {
      const key = `${reminder.id}:${reminder.remind_at}`;
      if (claimed.current.has(key)) continue;
      claimed.current.add(key);

      acknowledge(reminder.id)
        .then(({ acknowledged }) => {
          if (!acknowledged) return;

          const open = () => openTask(reminder.id);
          const due = reminder.due_time ? `Due at ${reminder.due_time.slice(0, 5)}` : undefined;
          const shown = showNotification(reminder.title, {
            body: due ?? 'Reminder',
            tag: `reminder-${key}`,
            onClick: open,
          });
          if (!shown) {
            toast({
              message: `Reminder: ${reminder.title}`,
              action: { label: 'Open', onClick: open },
              duration: 20_000,
            });
          }
        })
        // Not claimed (for example offline): try again at the next poll.
        .catch(() => claimed.current.delete(key));
    }
  }, [due.data, acknowledge, openTask, toast]);

  return null;
}
