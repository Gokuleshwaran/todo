'use client';

import { format, parseISO } from 'date-fns';
import type { Task } from '@todo/shared';
import { pluralize } from '@/lib/stats';

/** How many dots a day shows; more tasks than this add a "+". */
const DOT_LIMIT = 3;

interface MonthDayCompactProps {
  date: string;
  tasks: Task[];
  isToday: boolean;
  inMonth: boolean;
  selected: boolean;
  colorOf: (task: Task) => string;
  onSelect: (date: string) => void;
}

/** One day of the month grid on a small screen: the number and a dot per task. Tapping it lists the day below. */
export function MonthDayCompact({
  date,
  tasks,
  isToday,
  inMonth,
  selected,
  colorOf,
  onSelect,
}: MonthDayCompactProps) {
  const day = parseISO(date);

  return (
    <button
      type="button"
      onClick={() => onSelect(date)}
      aria-pressed={selected}
      aria-current={isToday ? 'date' : undefined}
      aria-label={`${format(day, 'EEEE d MMMM')}, ${pluralize(tasks.length, 'task')}`}
      className={
        'flex min-h-14 min-w-0 flex-col items-center gap-1 border-b border-r border-foreground/10 p-1 ' +
        (selected
          ? 'bg-foreground/10 outline outline-2 -outline-offset-2 outline-foreground/60'
          : '') +
        (inMonth || selected ? '' : ' bg-foreground/5')
      }
    >
      <span
        className={
          'flex h-6 min-w-6 items-center justify-center rounded-full px-1 text-xs ' +
          (isToday ? 'bg-foreground font-semibold text-background' : '') +
          (inMonth ? '' : ' opacity-60')
        }
      >
        {format(day, 'd')}
      </span>
      <span aria-hidden="true" className="flex h-2 items-center gap-0.5">
        {tasks.slice(0, DOT_LIMIT).map((task) => (
          <span
            key={task.id}
            className={'h-1.5 w-1.5 rounded-full ' + (task.status === 'done' ? 'opacity-40' : '')}
            style={{ backgroundColor: colorOf(task) }}
          />
        ))}
        {tasks.length > DOT_LIMIT && <span className="text-[0.625rem] leading-none">+</span>}
      </span>
    </button>
  );
}
