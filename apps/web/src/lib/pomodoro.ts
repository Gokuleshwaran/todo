import {
  POMODORO_DEFAULT_BREAK_MINUTES,
  POMODORO_DEFAULT_WORK_MINUTES,
  POMODORO_MAX_MINUTES,
} from '@todo/shared';

/** localStorage keys. The settings are kept per browser. */
export const WORK_MINUTES_KEY = 'pomodoro-work-minutes';
export const BREAK_MINUTES_KEY = 'pomodoro-break-minutes';
/** When the current break ends (milliseconds since 1970), or '' when there is none. */
export const BREAK_ENDS_KEY = 'pomodoro-break-ends';

export const BREAK_MAX_MINUTES = 60;

/** A stored or typed number of minutes, kept within 1..max; `fallback` when it is not a number. */
export function parseMinutes(text: string, fallback: number, max: number): number {
  const value = Math.round(Number(text));
  if (!Number.isFinite(value) || text.trim() === '') return fallback;
  return Math.min(max, Math.max(1, value));
}

export function workMinutesFrom(stored: string): number {
  return parseMinutes(stored, POMODORO_DEFAULT_WORK_MINUTES, POMODORO_MAX_MINUTES);
}

export function breakMinutesFrom(stored: string): number {
  return parseMinutes(stored, POMODORO_DEFAULT_BREAK_MINUTES, BREAK_MAX_MINUTES);
}

/** Seconds left of a countdown that started at `startedAt` and lasts `plannedSeconds`. */
export function secondsLeft(startedAt: string, plannedSeconds: number, now: number): number {
  return plannedSeconds - (now - Date.parse(startedAt)) / 1000;
}
