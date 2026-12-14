import {
  addDays,
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  parseISO,
  startOfMonth,
  startOfWeek,
} from 'date-fns';
import type { Task } from '@todo/shared';

const ISO_DATE = 'yyyy-MM-dd';
/** Weeks start on Monday. */
const WEEK = { weekStartsOn: 1 } as const;

export const WEEKDAY_HEADINGS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/** The weeks shown for the month of `date`: whole weeks, so days of the neighbouring months fill the edges. */
export function monthGrid(date: string): string[][] {
  const day = parseISO(date);
  const days = eachDayOfInterval({
    start: startOfWeek(startOfMonth(day), WEEK),
    end: endOfWeek(endOfMonth(day), WEEK),
  }).map((item) => format(item, ISO_DATE));

  const weeks: string[][] = [];
  for (let index = 0; index < days.length; index += 7) {
    weeks.push(days.slice(index, index + 7));
  }
  return weeks;
}

/** The seven days, Monday to Sunday, of the week of `date`. */
export function weekDays(date: string): string[] {
  const monday = startOfWeek(parseISO(date), WEEK);
  return Array.from({ length: 7 }, (_, index) => format(addDays(monday, index), ISO_DATE));
}

/** The first day of the month `count` months away. */
export function shiftMonth(date: string, count: number): string {
  return format(addMonths(startOfMonth(parseISO(date)), count), ISO_DATE);
}

export function shiftDays(date: string, count: number): string {
  return format(addDays(parseISO(date), count), ISO_DATE);
}

/** "December 2026". */
export function monthTitle(date: string): string {
  return format(parseISO(date), 'MMMM yyyy');
}

/** "14 – 20 Dec 2026", or with both months when the week crosses one. */
export function weekTitle(date: string): string {
  const days = weekDays(date);
  const first = parseISO(days[0] ?? date);
  const last = parseISO(days[6] ?? date);
  const sameMonth = first.getMonth() === last.getMonth();
  return `${format(first, sameMonth ? 'd' : 'd MMM')} – ${format(last, 'd MMM yyyy')}`;
}

export function isSameMonth(a: string, b: string): boolean {
  return a.slice(0, 7) === b.slice(0, 7);
}

/** Tasks per due date. Within a day: tasks without a time first, then by time. */
export function tasksByDay(tasks: Task[]): Map<string, Task[]> {
  const byDay = new Map<string, Task[]>();
  for (const task of tasks) {
    if (!task.due_date) continue;
    byDay.set(task.due_date, [...(byDay.get(task.due_date) ?? []), task]);
  }
  for (const list of byDay.values()) {
    list.sort((a, b) => (a.due_time ?? '').localeCompare(b.due_time ?? ''));
  }
  return byDay;
}
