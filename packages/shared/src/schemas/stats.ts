import { z } from 'zod';
import { dateStringSchema } from './task';

/** The periods the dashboard can show, in days ending today. */
export const STATS_PERIODS = [7, 30, 90] as const;
export const STATS_DEFAULT_PERIOD = 30;
/** Weeks in the "completed per week" series, the current week included. */
export const STATS_WEEKS = 12;
/** How far back streaks are counted, in days ending today. */
export const STATS_STREAK_DAYS = 365;

export const statsPeriodSchema = z.union(
  [z.literal(7), z.literal(30), z.literal(90)],
  'Use 7, 30 or 90 days',
);

/** The query of `GET /stats`. */
export const statsQuerySchema = z.object({
  /** The user's local date; the period ends on it. */
  today: dateStringSchema,
  days: z.coerce.number().pipe(statsPeriodSchema).default(STATS_DEFAULT_PERIOD),
});

/** Dashboard numbers, as returned by `GET /stats`. Tasks are top-level tasks; subtasks do not count. */
export const statsSchema = z.object({
  /** First and last day of the period. */
  from: dateStringSchema,
  to: dateStringSchema,
  days: statsPeriodSchema,
  /** Tasks completed on each day of the period, oldest first, days without any included. */
  completed_per_day: z.array(z.object({ date: dateStringSchema, count: z.number().int().min(0) })),
  /** Tasks completed in each of the last `STATS_WEEKS` weeks (Monday to Sunday), oldest first. */
  completed_per_week: z.array(
    z.object({ week_start: dateStringSchema, count: z.number().int().min(0) }),
  ),
  /** Days in a row with at least one completed task, within the last `STATS_STREAK_DAYS` days. */
  streak: z.object({
    /** Ends today, or yesterday while nothing is completed yet today. */
    current: z.number().int().min(0),
    longest: z.number().int().min(0),
  }),
  /** Of the tasks due in the period, how many are done. `rate` is 0–1, null when none were due. */
  completion_rate: z.object({
    done: z.number().int().min(0),
    total: z.number().int().min(0),
    rate: z.number().min(0).max(1).nullable(),
  }),
  /** Time tracked in the period, over all tasks. */
  total_seconds: z.number().int().min(0),
  /** The same time per project, most time first. `project_id` null is the Inbox. */
  time_by_project: z.array(
    z.object({
      project_id: z.uuid().nullable(),
      name: z.string(),
      color: z.string(),
      seconds: z.number().int().min(0),
    }),
  ),
});

export type StatsPeriod = z.infer<typeof statsPeriodSchema>;
export type StatsQuery = z.infer<typeof statsQuerySchema>;
export type Stats = z.infer<typeof statsSchema>;
