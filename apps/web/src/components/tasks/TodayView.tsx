'use client';

import { useLocalToday } from '@/hooks/useLocalToday';
import { useTasks, type TaskListParams } from '@/hooks/useTasks';
import { AddTaskInput } from './AddTaskInput';
import { TaskList } from './TaskList';

/** Today: overdue tasks on top, then what is due today. New tasks here are due today. */
export function TodayView() {
  // "Today" is the user's local day, worked out in the browser and sent to the API.
  const today = useLocalToday();
  const list: TaskListParams = { view: 'today', today: today ?? undefined };
  const tasks = useTasks(list, { enabled: today !== null });

  // ISO dates compare correctly as strings. The API already sorted by priority, then time.
  const overdue = tasks.data?.filter((task) => today && task.due_date && task.due_date < today);
  const dueToday = tasks.data?.filter((task) => !overdue?.includes(task));
  const hasOverdue = Boolean(overdue && overdue.length > 0);

  return (
    <div className="flex max-w-2xl flex-col gap-4">
      <h1 className="text-2xl font-semibold tracking-tight">Today</h1>
      {today && <AddTaskInput list={list} defaults={{ due_date: today }} />}

      {hasOverdue && (
        <section aria-labelledby="overdue-heading" className="flex flex-col">
          <h2 id="overdue-heading" className="text-sm font-semibold text-danger">
            Overdue <span className="font-normal opacity-80">({overdue?.length})</span>
          </h2>
          <TaskList
            tasks={overdue}
            isLoading={false}
            isError={false}
            onRetry={() => void tasks.refetch()}
            emptyMessage=""
            canReschedule
          />
        </section>
      )}

      <section aria-labelledby="today-heading" className="flex flex-col">
        <h2 id="today-heading" className={hasOverdue ? 'text-sm font-semibold' : 'sr-only'}>
          Due today
        </h2>
        <TaskList
          tasks={dueToday}
          isLoading={tasks.isPending}
          isError={tasks.isError}
          error={tasks.error}
          onRetry={() => void tasks.refetch()}
          emptyMessage={hasOverdue ? 'Nothing else is due today.' : 'No tasks due today. Add one?'}
          offerAdd
        />
      </section>
    </div>
  );
}
