import { addMinutes, format, parseISO } from 'date-fns';

/** The format of an <input type="datetime-local"> value, in the user's local time. */
const LOCAL_INPUT = "yyyy-MM-dd'T'HH:mm";

/** A stored timestamp as a datetime-local value. */
export function toLocalInput(timestamp: string): string {
  return format(parseISO(timestamp), LOCAL_INPUT);
}

/** A datetime-local value as an ISO timestamp for the API. */
export function fromLocalInput(local: string): string {
  return new Date(local).toISOString();
}

/** The datetime-local value `minutes` before a task is due. */
export function beforeDue(dueDate: string, dueTime: string, minutes: number): string {
  const due = new Date(`${dueDate}T${dueTime.slice(0, 5)}`);
  return format(addMinutes(due, -minutes), LOCAL_INPUT);
}

export const REMINDER_SHORTCUTS = [
  { label: 'At due time', minutes: 0 },
  { label: '10 minutes before', minutes: 10 },
  { label: '1 hour before', minutes: 60 },
] as const;
