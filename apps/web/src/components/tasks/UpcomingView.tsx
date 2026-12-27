'use client';

import { UPCOMING_DAYS } from '@todo/shared';
import { useLocalToday } from '@/hooks/useLocalToday';
import { useTasks, type TaskListParams } from '@/hooks/useTasks';
import { dayHeading, daysFrom } from '@/lib/dates';
import { AddTaskInput } from './AddTaskInput';
import { TaskList } from './TaskList';

/** The next seven days, one section per day, each with its own add-task input. */
export function UpcomingView() {
  const today = useLocalToday();
  const list: TaskListParams = { view: 'upcoming', today: today ?? undefined };
  const tasks = useTasks(list, { enabled: today !== null });
  const days = today ? daysFrom(today, UPCOMING_DAYS) : [];

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <h1 className="text-2xl font-semibold tracking-tight">Upcoming</h1>

      {!tasks.isSuccess ? (
        <TaskList
          tasks={undefined}
          isLoading={tasks.isPending}
          isError={tasks.isError}
          error={tasks.error}
          onRetry={() => void tasks.refetch()}
          emptyMessage=""
        />
      ) : (
        days.map((day, index) => {
          const heading = dayHeading(day);
          const headingId = `upcoming-${day}`;
          return (
            <section key={day} aria-labelledby={headingId} className="flex flex-col gap-2">
              <h2 id={headingId} className="text-sm font-semibold">
                {heading}
                {index === 0 && <span className="font-normal opacity-60"> · Today</span>}
                {index === 1 && <span className="font-normal opacity-60"> · Tomorrow</span>}
              </h2>
              {/* The API already sorted by priority, then due time; grouping happens here. */}
              <TaskList
                tasks={tasks.data.filter((task) => task.due_date === day)}
                isLoading={false}
                isError={false}
                onRetry={() => void tasks.refetch()}
                emptyMessage="Nothing planned."
              />
              <AddTaskInput
                list={list}
                defaults={{ due_date: day }}
                label={`Add task for ${heading}`}
              />
            </section>
          );
        })
      )}
    </div>
  );
}
