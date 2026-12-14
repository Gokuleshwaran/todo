/** A length of time for reading, such as "45m" or "1h 20m". Seconds are rounded to the minute. */
export function formatDuration(seconds: number): string {
  const minutes = Math.round(Math.max(0, seconds) / 60);
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `${rest}m`;
  return rest === 0 ? `${hours}h` : `${hours}h ${rest}m`;
}

/** A running clock, such as "04:09" or "1:02:03". */
export function formatClock(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const pad = (value: number) => String(value).padStart(2, '0');
  const tail = `${pad(minutes)}:${pad(total % 60)}`;
  return hours > 0 ? `${hours}:${tail}` : tail;
}

export const MAX_ENTRY_SECONDS = 24 * 60 * 60;

/** Hours and minutes as typed into a form, in seconds; null when either is not a whole number ≥ 0. */
export function secondsFromFields(hours: string, minutes: string): number | null {
  const parts = [hours, minutes].map((text) => (text.trim() === '' ? 0 : Number(text)));
  if (parts.some((value) => !Number.isInteger(value) || value < 0)) return null;
  return (parts[0] ?? 0) * 3600 + (parts[1] ?? 0) * 60;
}

/** What is wrong with an entry's length, or null when it can be saved. */
export function durationError(seconds: number | null): string | null {
  if (seconds === null) return 'Enter whole numbers for hours and minutes.';
  if (seconds <= 0) return 'The duration must be more than 0.';
  if (seconds > MAX_ENTRY_SECONDS) return 'The duration can be at most 24 hours.';
  return null;
}
