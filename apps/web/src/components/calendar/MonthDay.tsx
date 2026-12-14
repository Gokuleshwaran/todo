'use client';

import type { ReactNode } from 'react';
import { useDroppable } from '@dnd-kit/core';
import { format, parseISO } from 'date-fns';
import type { Task } from '@todo/shared';

/** How many tasks a day of the month grid shows before "+N more". */
export const MONTH_DAY_LIMIT = 3;

interface MonthDayProps {
  date: string;
  tasks: Task[];
  isToday: boolean;
  /** False for the days of the neighbouring months that fill the first and last week. */
  inMonth: boolean;
  renderTask: (task: Task) => ReactNode;
  onAdd: (date: string) => void;
  onShowAll: (date: string) => void;
}

/** One day of the month grid. Clicking its empty space starts a new task for that date. */
export function MonthDay({
  date,
  tasks,
  isToday,
  inMonth,
  renderTask,
  onAdd,
  onShowAll,
}: MonthDayProps) {
  // A task dragged here gets this day as its due date.
  const { setNodeRef, isOver } = useDroppable({ id: date });
  const day = parseISO(date);
  const hidden = tasks.length - MONTH_DAY_LIMIT;

  return (
    <div
      ref={setNodeRef}
      onClick={(event) => {
        // Only the cell's own empty space; clicks on tasks and buttons are theirs.
        if (event.target === event.currentTarget) onAdd(date);
      }}
      className={
        'flex min-h-28 cursor-pointer flex-col gap-1 border-b border-r border-foreground/10 p-1 ' +
        (isOver
          ? 'bg-foreground/15 outline outline-2 -outline-offset-2 outline-foreground/60'
          : '') +
        (inMonth || isOver ? '' : 'bg-foreground/5')
      }
    >
      <button
        type="button"
        onClick={() => onAdd(date)}
        aria-label={`Add a task on ${format(day, 'EEEE d MMMM')}`}
        aria-current={isToday ? 'date' : undefined}
        className={
          'flex h-6 w-6 items-center justify-center self-end rounded-full text-xs hover:bg-foreground/10 ' +
          (isToday ? 'bg-foreground font-semibold text-background hover:bg-foreground' : '') +
          (inMonth ? '' : ' opacity-50')
        }
      >
        {format(day, 'd')}
      </button>
      {tasks.slice(0, MONTH_DAY_LIMIT).map((task) => (
        <div key={task.id}>{renderTask(task)}</div>
      ))}
      {hidden > 0 && (
        <button
          type="button"
          onClick={() => onShowAll(date)}
          className="self-start px-1 text-xs underline opacity-80"
        >
          +{hidden} more
        </button>
      )}
    </div>
  );
}
