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
  created_at: z.string(),
  updated_at: z.string(),
});

/** The running timer, with the title of its task for the timer widget. */
export const runningEntrySchema = timeEntrySchema.extend({
  task_title: z.string(),
});

export const startTimerSchema = z.object({
  task_id: z.uuid(),
  /** The user's local date, stored as the entry's `entry_date`. */
  today: dateStringSchema,
});

export type TimeEntryKind = z.infer<typeof timeEntryKindSchema>;
export type TimeEntry = z.infer<typeof timeEntrySchema>;
export type RunningEntry = z.infer<typeof runningEntrySchema>;
export type StartTimerInput = z.input<typeof startTimerSchema>;
export type StartTimerData = z.output<typeof startTimerSchema>;
