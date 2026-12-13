import type { Task } from '@todo/shared';
import { useToast } from '@/components/ui/ToastProvider';
import { requestNotificationPermission } from '@/lib/notify';
import { useLocalToday } from './useLocalToday';
import { usePomodoroSettings } from './usePomodoroSettings';
import { useStartTimer } from './useTimer';

/** Starts a focus (Pomodoro) session on a task, with the length from the settings. */
export function useStartFocus() {
  const today = useLocalToday();
  const { workMinutes } = usePomodoroSettings();
  const startTimer = useStartTimer();
  const toast = useToast();

  return {
    workMinutes,
    ready: today !== null,
    start: (task: Pick<Task, 'id' | 'title'>) => {
      if (!today) return;
      // The end of the session is announced with a notification; ask once, on this click.
      void requestNotificationPermission();
      startTimer.mutate(
        { task_id: task.id, title: task.title, today, focusSeconds: workMinutes * 60 },
        { onError: () => toast({ tone: 'error', message: 'Could not start the focus session.' }) },
      );
    },
  };
}
