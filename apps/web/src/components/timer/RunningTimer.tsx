'use client';

import { useEffect, useRef } from 'react';
import type { RunningEntry } from '@todo/shared';
import { useToast } from '@/components/ui/ToastProvider';
import { useNow } from '@/hooks/useNow';
import { usePomodoroSettings } from '@/hooks/usePomodoroSettings';
import { setStoredValue } from '@/hooks/useStoredValue';
import { useStopTimer } from '@/hooks/useTimer';
import { formatClock } from '@/lib/duration';
import { playChime, showNotification } from '@/lib/notify';
import { BREAK_ENDS_KEY, secondsLeft } from '@/lib/pomodoro';

/** A session that ended longer ago than this ended while the app was closed: save it quietly. */
const LATE_SECONDS = 60;

/**
 * The running timer in the top bar. A timer counts up; a focus session
 * counts down and, at zero, is saved and followed by a break.
 */
export function RunningTimer({ entry }: { entry: RunningEntry }) {
  const now = useNow();
  const stopTimer = useStopTimer();
  const toast = useToast();
  const { breakMinutes } = usePomodoroSettings();
  const finished = useRef<string | null>(null);

  const isFocus = entry.kind === 'pomodoro' && entry.planned_seconds !== null;
  const elapsed = now === 0 ? 0 : (now - Date.parse(entry.started_at)) / 1000;
  const left = isFocus ? secondsLeft(entry.started_at, entry.planned_seconds ?? 0, now) : null;
  const sessionOver = now !== 0 && left !== null && left <= 0 && entry.id !== 'optimistic';
  const late = left !== null && left < -LATE_SECONDS;
  const { mutate: stop } = stopTimer;

  useEffect(() => {
    if (!sessionOver || finished.current === entry.id) return;
    finished.current = entry.id;

    // The server saves the session with its planned length, however late this arrives.
    stop(undefined);
    if (late) {
      toast({ message: `Your focus session on “${entry.task_title}” ended and was saved.` });
      return;
    }

    setStoredValue(BREAK_ENDS_KEY, String(Date.now() + breakMinutes * 60_000));
    playChime();
    const body = `“${entry.task_title}” is saved. Take a ${breakMinutes}-minute break.`;
    const shown = showNotification('Focus session finished', { body, tag: `focus-${entry.id}` });
    if (!shown) toast({ message: `Focus session finished. ${body}`, duration: 10_000 });
  }, [sessionOver, late, entry.id, entry.task_title, breakMinutes, stop, toast]);

  return (
    <div
      aria-label={isFocus ? 'Focus session' : 'Running timer'}
      className="flex min-w-0 items-center sm:mr-auto gap-2 rounded-md border border-foreground/20 px-3 py-1 text-sm"
    >
      <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full bg-red-500" />
      {isFocus && <span className="shrink-0 font-medium">Focus</span>}
      <span className="hidden max-w-56 truncate sm:inline" title={entry.task_title}>
        {entry.task_title}
      </span>
      {now !== 0 && (
        <span className="tabular-nums" role="timer">
          {formatClock(left !== null ? Math.ceil(Math.max(0, left)) : elapsed)}
        </span>
      )}
      <button
        type="button"
        onClick={() =>
          stop(undefined, {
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
