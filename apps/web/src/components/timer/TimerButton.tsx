'use client';

import type { Task } from '@todo/shared';
import { useToast } from '@/components/ui/ToastProvider';
import { useLocalToday } from '@/hooks/useLocalToday';
import { useRunningTimer, useStartTimer, useStopTimer } from '@/hooks/useTimer';

interface TimerButtonProps {
  task: Pick<Task, 'id' | 'title'>;
  /** Shows "Start timer" / "Stop timer" next to the icon. */
  withLabel?: boolean;
}

/** Play button that starts a timer on the task; while it runs, a stop button. */
export function TimerButton({ task, withLabel = false }: TimerButtonProps) {
  const today = useLocalToday();
  const running = useRunningTimer();
  const startTimer = useStartTimer();
  const stopTimer = useStopTimer();
  const toast = useToast();

  const active = running.data?.task_id === task.id;
  const label = active ? 'Stop timer' : 'Start timer';

  function toggle() {
    if (active) {
      stopTimer.mutate(undefined, {
        onError: () => toast({ tone: 'error', message: 'Could not stop the timer.' }),
      });
      return;
    }
    if (!today) return;
    startTimer.mutate(
      { task_id: task.id, title: task.title, today },
      { onError: () => toast({ tone: 'error', message: 'Could not start the timer.' }) },
    );
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={today === null}
      aria-label={`${label} for "${task.title}"`}
      title={label}
      className={
        'inline-flex shrink-0 items-center gap-1 rounded-md hover:bg-foreground/10 ' +
        (withLabel
          ? 'border border-foreground/20 px-3 py-1.5 text-sm '
          : 'h-6 w-6 justify-center ') +
        (active ? 'text-red-600' : '')
      }
    >
      <svg aria-hidden="true" viewBox="0 0 16 16" className="h-3.5 w-3.5 fill-current">
        {active ? (
          <rect x="3.5" y="3.5" width="9" height="9" rx="1" />
        ) : (
          <path d="M4.5 2.5v11l9-5.5z" />
        )}
      </svg>
      {withLabel && label}
    </button>
  );
}
