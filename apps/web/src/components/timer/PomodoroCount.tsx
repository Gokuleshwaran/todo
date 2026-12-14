'use client';

import { isCompletedPomodoro } from '@todo/shared';
import { useLocalToday } from '@/hooks/useLocalToday';
import { useDayEntries } from '@/hooks/useTimer';

/** How many focus sessions were completed on the task today; nothing when there are none. */
export function PomodoroCount({ taskId }: { taskId: string }) {
  const today = useLocalToday();
  const entries = useDayEntries(today);
  const count =
    entries.data?.filter((entry) => entry.task_id === taskId && isCompletedPomodoro(entry))
      .length ?? 0;
  if (count === 0) return null;

  return (
    <span
      className="inline-flex shrink-0 items-center gap-1 text-xs opacity-80"
      title="Pomodoros completed today"
    >
      <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full bg-red-500" />
      {count}
      <span className="sr-only"> {count === 1 ? 'Pomodoro' : 'Pomodoros'} completed today</span>
    </span>
  );
}
