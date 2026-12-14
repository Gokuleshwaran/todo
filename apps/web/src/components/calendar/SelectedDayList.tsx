'use client';

import type { ReactNode } from 'react';
import { format, parseISO } from 'date-fns';
import type { Task } from '@todo/shared';
import { AddTaskInput } from '@/components/tasks/AddTaskInput';
import type { TaskListParams } from '@/hooks/useTasks';

interface SelectedDayListProps {
  date: string;
  tasks: Task[];
  isToday: boolean;
  /** The calendar range on screen, so a task added here shows up at once. */
  list: TaskListParams;
  renderTask: (task: Task) => ReactNode;
}

/** The tasks of the day picked in the small-screen month grid, with an input to add one. */
export function SelectedDayList({ date, tasks, isToday, list, renderTask }: SelectedDayListProps) {
  return (
    <section aria-labelledby="calendar-day-heading" className="flex flex-col gap-2">
      <h2 id="calendar-day-heading" aria-live="polite" className="text-sm font-semibold">
        {format(parseISO(date), 'EEEE d MMMM')}
        {isToday && <span className="font-normal opacity-70"> · today</span>}
      </h2>
      {tasks.length === 0 ? (
        <p className="text-sm opacity-70">No tasks on this day.</p>
      ) : (
        <ul className="flex flex-col gap-1">
          {tasks.map((task) => (
            <li key={task.id}>{renderTask(task)}</li>
          ))}
        </ul>
      )}
      <AddTaskInput list={list} defaults={{ due_date: date }} label="Add a task on this day" />
    </section>
  );
}
