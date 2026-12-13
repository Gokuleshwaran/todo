'use client';

import type { ReactNode } from 'react';
import type { Task } from '@todo/shared';
import { isSameMonth, WEEKDAY_HEADINGS } from '@/lib/calendar';
import { MonthDay } from './MonthDay';

interface MonthGridProps {
  weeks: string[][];
  /** Any day of the month being shown. */
  month: string;
  today: string;
  tasksByDay: Map<string, Task[]>;
  renderTask: (task: Task) => ReactNode;
  onAdd: (date: string) => void;
  onShowAll: (date: string) => void;
}

/** A month as a grid of weeks, Monday first. */
export function MonthGrid({
  weeks,
  month,
  today,
  tasksByDay,
  renderTask,
  onAdd,
  onShowAll,
}: MonthGridProps) {
  return (
    <div className="min-w-[44rem] border-l border-t border-foreground/10">
      <div className="grid grid-cols-7">
        {WEEKDAY_HEADINGS.map((name) => (
          <div
            key={name}
            className="border-b border-r border-foreground/10 px-2 py-1 text-xs font-medium opacity-70"
          >
            {name}
          </div>
        ))}
      </div>
      {weeks.map((week) => (
        <div key={week[0]} className="grid grid-cols-7">
          {week.map((date) => (
            <MonthDay
              key={date}
              date={date}
              tasks={tasksByDay.get(date) ?? []}
              isToday={date === today}
              inMonth={isSameMonth(date, month)}
              renderTask={renderTask}
              onAdd={onAdd}
              onShowAll={onShowAll}
            />
          ))}
        </div>
      ))}
    </div>
  );
}
