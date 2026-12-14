import { z } from 'zod';
import { dateStringSchema } from './task';

/** The longest range `GET /stats` accepts, in days, both ends included. */
export const STATS_MAX_RANGE_DAYS = 366;
/** Weeks in the "completed per week" series, the current week included. */
export const STATS_WEEKS = 12;
/** How far back streaks are counted, in days ending today. */
export const STATS_STREAK_DAYS = 365;
/** The name tasks without a project are grouped under. */
export const STATS_NO_PROJECT = 'No project';

const DAY_MS = 24 * 60 * 60 * 1000;
/** Days from `from` to `to`, both included. Both are valid `YYYY-MM-DD` dates. */
const rangeDays = (from: string, to: string) =>
  Math.round((Date.parse(to) - Date.parse(from)) / DAY_MS) + 1;

/** The query of `GET /stats`. */
export const statsQuerySchema = z
  .object({
    /** First and last day of the range. */
    from: dateStringSchema,
    to: dateStringSchema,
    /** The user's local date: "today", overdue and streaks are counted from it. */
    today: dateStringSchema,
  })
  .refine((query) => query.from <= query.to, {
    path: ['to'],
    message: 'The range must end on or after its first day',
  })
  .refine((query) => rangeDays(query.from, query.to) <= STATS_MAX_RANGE_DAYS, {
    path: ['to'],
    message: `The range can be at most ${STATS_MAX_RANGE_DAYS} days`,
  });

const count = z.number().int().min(0);

/** Dashboard numbers, as returned by `GET /stats`. Tasks are top-level tasks; subtasks do not count. */
export const statsSchema = z.object({
  from: dateStringSchema,
  to: dateStringSchema,
  summary: z.object({
    completed_in_range: count,
    completed_today: count,
    /** Tasks that are not done, whatever their due date. */
    open: count,
    /** Open tasks due before today. */
    overdue: count,
    /** Days in a row with a completed task, ending today, or yesterday while today has none yet. */
    streak_days: count,
    /** The longest such run within the last `STATS_STREAK_DAYS` days. */
    longest_streak: count,
    /** Of the tasks due in the range, how many are done. `rate` is 0–1, null when none were due. */
    completion_rate: z.object({
      done: count,
      total: count,
      rate: z.number().min(0).max(1).nullable(),
    }),
    /** Time tracked in the range. */
    tracked_seconds: count,
  }),
  /** One row per day of the range, oldest first, days with nothing included. */
  per_day: z.array(z.object({ date: dateStringSchema, completed: count, tracked_seconds: count })),
  /** Tasks completed in each of the last `STATS_WEEKS` weeks (Monday to Sunday) up to today, oldest first. */
  per_week: z.array(z.object({ week_start: dateStringSchema, completed: count })),
  /**
   * Projects with a task completed or time tracked in the range, most time first.
   * `project_id` null groups the tasks without a project.
   */
  per_project: z.array(
    z.object({
      project_id: z.uuid().nullable(),
      name: z.string(),
      color: z.string(),
      completed: count,
      tracked_seconds: count,
    }),
  ),
});

export type StatsQuery = z.infer<typeof statsQuerySchema>;
export type Stats = z.infer<typeof statsSchema>;
