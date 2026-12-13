'use client';

import type { ReactNode } from 'react';
import { format, parseISO } from 'date-fns';
import type { Task } from '@todo/shared';
import { AddTaskInput } from '@/components/tasks/AddTaskInput';
import type { TaskListParams } from '@/hooks/useTasks';

interface WeekDayProps {
  date: string;
  tasks: Task[];
  isToday: boolean;
  /** The calendar range on screen, so a task added here shows up at once. */
  list: TaskListParams;
  renderTask: (task: Task) => ReactNode;
}

/** One day column of the week view: every task of the day, and an input to add one. */
export function WeekDay({ date, tasks, isToday, list, renderTask }: WeekDayProps) {
  const day = parseISO(date);
  const headingId = `week-day-${date}`;

  return (
    <section
      aria-labelledby={headingId}
      className="flex min-h-72 min-w-0 flex-col gap-2 border-b border-r border-foreground/10 p-2"
    >
      <h2
        id={headingId}
        aria-current={isToday ? 'date' : undefined}
        className="flex items-center gap-1 text-xs font-medium"
      >
        <span className="opacity-70">{format(day, 'EEE')}</span>
        <span
          className={
            'flex h-6 min-w-6 items-center justify-center rounded-full px-1 ' +
            (isToday ? 'bg-foreground font-semibold text-background' : '')
          }
        >
          {format(day, 'd')}
        </span>
      </h2>
      <ul className="flex flex-1 flex-col gap-1">
        {tasks.map((task) => (
          <li key={task.id}>{renderTask(task)}</li>
        ))}
      </ul>
      <AddTaskInput
        list={list}
        defaults={{ due_date: date }}
        label={`Add a task on ${format(day, 'EEEE d MMMM')}`}
        compact
      />
    </section>
  );
}
