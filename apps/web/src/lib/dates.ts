import { format } from 'date-fns';

/** The user's local calendar day as `YYYY-MM-DD`, the format the API expects for `today`. */
export function localToday(now: Date = new Date()): string {
  return format(now, 'yyyy-MM-dd');
}
