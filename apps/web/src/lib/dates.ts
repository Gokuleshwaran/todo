import { addDays, differenceInCalendarDays, format, parseISO } from 'date-fns';

const ISO_DATE = 'yyyy-MM-dd';

/** The user's local calendar day as `YYYY-MM-DD`, the format the API expects for `today`. */
export function localToday(now: Date = new Date()): string {
  return format(now, ISO_DATE);
}

/** `count` consecutive days as `YYYY-MM-DD`, starting with `start`. */
export function daysFrom(start: string, count: number): string[] {
  const first = parseISO(start);
  return Array.from({ length: count }, (_, index) => format(addDays(first, index), ISO_DATE));
}

/** A local clock time such as "14:05" from a timestamp. */
export function clockTime(timestamp: string): string {
  return format(parseISO(timestamp), 'HH:mm');
}

/** A day heading such as "Tue 15 Dec". */
export function dayHeading(date: string): string {
  return format(parseISO(date), 'EEE d MMM');
}

/** How long ago an overdue date was: "Yesterday" or "N days ago". */
export function overdueLabel(dueDate: string, today: string): string {
  const days = differenceInCalendarDays(parseISO(today), parseISO(dueDate));
  return days <= 1 ? 'Yesterday' : `${days} days ago`;
}

/** A page title with the overdue count in front, such as "(3) Today"; without it when nothing is overdue. */
export function titleWithOverdue(title: string, overdue: number): string {
  const plain = title.replace(/^\(\d+\) /, '');
  return overdue > 0 ? `(${overdue}) ${plain}` : plain;
}

/** Milliseconds from `now` until just after the next local midnight. */
export function msUntilTomorrow(now: Date = new Date()): number {
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 1);
  return next.getTime() - now.getTime();
}
