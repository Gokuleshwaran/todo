'use client';

import { useToast } from '@/components/ui/ToastProvider';
import { useRunningTimer, useStopTimer } from '@/hooks/useTimer';
import { ElapsedClock } from './ElapsedClock';

/** Top-bar widget: the task being timed, the elapsed time and a stop button. */
export function TimerWidget() {
  const running = useRunningTimer();
  const stopTimer = useStopTimer();
  const toast = useToast();

  const entry = running.data;
  if (!entry) return null;

  return (
    <div
      aria-label="Running timer"
      className="mr-auto flex min-w-0 items-center gap-2 rounded-md border border-foreground/20 px-3 py-1 text-sm"
    >
      <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full bg-red-500" />
      <span className="max-w-56 truncate" title={entry.task_title}>
        {entry.task_title}
      </span>
      <ElapsedClock startedAt={entry.started_at} />
      <button
        type="button"
        onClick={() =>
          stopTimer.mutate(undefined, {
            onError: () => toast({ tone: 'error', message: 'Could not stop the timer.' }),
          })
        }
        className="rounded-md border border-foreground/20 px-2 py-0.5 text-xs hover:bg-foreground/5"
      >
        Stop
      </button>
    </div>
  );
}
