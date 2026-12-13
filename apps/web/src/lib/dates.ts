import { addDays, format, parseISO } from 'date-fns';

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
