'use client';

import type { ReactNode } from 'react';
import type { Task } from '@todo/shared';
import type { TaskListParams } from '@/hooks/useTasks';
import { WeekDay } from './WeekDay';

interface WeekGridProps {
  days: string[];
  today: string;
  tasksByDay: Map<string, Task[]>;
  list: TaskListParams;
  renderTask: (task: Task) => ReactNode;
}

/** A week as seven day columns, Monday first. */
export function WeekGrid({ days, today, tasksByDay, list, renderTask }: WeekGridProps) {
  return (
    <div className="grid min-w-[56rem] grid-cols-7 border-l border-t border-foreground/10">
      {days.map((date) => (
        <WeekDay
          key={date}
          date={date}
          tasks={tasksByDay.get(date) ?? []}
          isToday={date === today}
          list={list}
          renderTask={renderTask}
        />
      ))}
    </div>
  );
}
