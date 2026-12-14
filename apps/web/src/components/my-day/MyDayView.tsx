'use client';

import { format, parseISO } from 'date-fns';
import { AddTaskInput } from '@/components/tasks/AddTaskInput';
import { TaskList } from '@/components/tasks/TaskList';
import { useLocalToday } from '@/hooks/useLocalToday';
import { useMyDay } from '@/hooks/useMyDay';
import { formatDuration } from '@/lib/duration';
import { SuggestionsPanel } from './SuggestionsPanel';

/** My Day: the tasks picked for today. It starts empty each new day. */
export function MyDayView() {
  const today = useLocalToday();
  const myDay = useMyDay(today);

  const tasks = myDay.data?.tasks;
  const open = tasks?.filter((task) => task.status !== 'done') ?? [];
  const done = tasks?.filter((task) => task.status === 'done') ?? [];
  const total = open.length + done.length;

  return (
    <div className="flex max-w-2xl flex-col gap-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">My Day</h1>
        {today && <p className="text-sm opacity-70">{format(parseISO(today), 'EEEE d MMMM')}</p>}
      </div>

      {myDay.data && (
        <p className="text-sm" aria-live="polite">
          <span className="font-medium">
            {done.length} of {total} done
          </span>
          <span className="opacity-70">
            {' '}
            · {formatDuration(myDay.data.tracked_seconds)} tracked today
          </span>
        </p>
      )}

      {/* Tasks added here are planned for today and due today. */}
      {today && <AddTaskInput defaults={{ due_date: today, my_day_date: today }} />}

      {today && myDay.data && myDay.data.suggestions.length > 0 && (
        <SuggestionsPanel suggestions={myDay.data.suggestions} today={today} />
      )}

      <TaskList
        tasks={tasks ? [...open, ...done] : undefined}
        isLoading={myDay.isPending}
        isError={myDay.isError}
        error={myDay.error}
        onRetry={() => void myDay.refetch()}
        emptyMessage="Nothing planned for today yet. Add a task above, or use “Add to My Day” on any task."
      />
    </div>
  );
}
