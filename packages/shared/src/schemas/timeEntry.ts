import { z } from 'zod';
import { dateStringSchema } from './task';

export const timeEntryKindSchema = z.enum(['timer', 'pomodoro', 'manual']);

/** Time spent on a task. While `ended_at` is null the entry is a running timer. */
export const timeEntrySchema = z.object({
  id: z.string(),
  user_id: z.uuid(),
  task_id: z.uuid(),
  started_at: z.string(),
  ended_at: z.string().nullable(),
  duration_seconds: z.number().int().min(0).nullable(),
  /** The user's local date the time counts for. */
  entry_date: dateStringSchema,
  kind: timeEntryKindSchema,
  /** Focus sessions only: the length the session was started with. */
  planned_seconds: z.number().int().nullable(),
  created_at: z.string(),
  updated_at: z.string(),
});

/** The running timer, with the title of its task for the timer widget. */
export const runningEntrySchema = timeEntrySchema.extend({
  task_title: z.string(),
});

export const POMODORO_DEFAULT_WORK_MINUTES = 25;
export const POMODORO_DEFAULT_BREAK_MINUTES = 5;
export const POMODORO_MAX_MINUTES = 180;

export const startTimerSchema = z
  .object({
    task_id: z.uuid(),
    /** The user's local date, stored as the entry's `entry_date`. */
    today: dateStringSchema,
    /** `pomodoro` starts a focus session of `planned_seconds`. */
    kind: z.enum(['timer', 'pomodoro']).default('timer'),
    planned_seconds: z
      .number()
      .int()
      .min(60)
      .max(POMODORO_MAX_MINUTES * 60)
      .optional(),
  })
  .refine((value) => (value.kind === 'pomodoro') === (value.planned_seconds !== undefined), {
    path: ['planned_seconds'],
    message: 'planned_seconds is required for a pomodoro and not allowed for a timer',
  });

/** A focus session that ran its full length (stopping early saves the time, but does not count). */
export function isCompletedPomodoro(
  entry: Pick<TimeEntry, 'kind' | 'planned_seconds' | 'duration_seconds'>,
): boolean {
  return (
    entry.kind === 'pomodoro' &&
    entry.planned_seconds !== null &&
    entry.duration_seconds !== null &&
    entry.duration_seconds >= entry.planned_seconds
  );
}

/** The query of `GET /time-entries`: the entries of one task, of one day, or both. */
export const listTimeEntriesQuerySchema = z
  .object({
    task_id: z.uuid().optional(),
    /** Entries whose `entry_date` is this day. */
    date: dateStringSchema.optional(),
  })
  .refine((value) => Boolean(value.task_id || value.date), {
    message: 'Provide task_id or date',
  });

/** The longest a single entry can be: 24 hours. */
export const TIME_ENTRY_MAX_SECONDS = 24 * 60 * 60;

const durationSchema = z
  .number()
  .int()
  .min(1, 'Duration must be more than 0')
  .max(TIME_ENTRY_MAX_SECONDS, 'Duration can be at most 24 hours');

/** Time added by hand; saved with kind `manual`. */
export const createTimeEntrySchema = z.object({
  task_id: z.uuid(),
  /** The user's local date the time counts for. */
  entry_date: dateStringSchema,
  duration_seconds: durationSchema,
});

export const updateTimeEntrySchema = z
  .object({
    entry_date: dateStringSchema.optional(),
    duration_seconds: durationSchema.optional(),
  })
  .refine((value) => Object.values(value).some((field) => field !== undefined), {
    message: 'Provide at least one field to update',
  });

export const timeEntryIdParamsSchema = z.object({
  id: z.uuid('Time entry id must be a UUID'),
});

export type CreateTimeEntryInput = z.infer<typeof createTimeEntrySchema>;
export type UpdateTimeEntryInput = z.infer<typeof updateTimeEntrySchema>;
export type ListTimeEntriesQuery = z.infer<typeof listTimeEntriesQuerySchema>;

export type TimeEntryKind = z.infer<typeof timeEntryKindSchema>;
export type TimeEntry = z.infer<typeof timeEntrySchema>;
export type RunningEntry = z.infer<typeof runningEntrySchema>;
export type StartTimerInput = z.input<typeof startTimerSchema>;
export type StartTimerData = z.output<typeof startTimerSchema>;
