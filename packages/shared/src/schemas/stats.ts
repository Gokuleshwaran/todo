import { z } from 'zod';
import { dateStringSchema } from './task';

/** The longest range `GET /stats` accepts, in days, both ends included. */
export const STATS_MAX_RANGE_DAYS = 366;
/** Days in the activity heatmap, ending today: 18 weeks. */
export const STATS_HEATMAP_DAYS = 126;
/** Days the weekday and hour patterns look back, ending today. */
export const STATS_PATTERN_DAYS = 90;
/** How far back streaks are counted, in days ending today. */
export const STATS_STREAK_DAYS = 365;
/** The name tasks without a project are grouped under. */
export const STATS_NO_PROJECT = 'No project';

const DAY_MS = 24 * 60 * 60 * 1000;
/** Days from `from` to `to`, both included. Both are valid `YYYY-MM-DD` dates. */
const rangeDays = (from: string, to: string) =>
  Math.round((Date.parse(to) - Date.parse(from)) / DAY_MS) + 1;

const isTimeZone = (value: string): boolean => {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: value });
    return true;
  } catch {
    return false;
  }
};

/** The query of `GET /stats`. */
export const statsQuerySchema = z
  .object({
    /** First and last day of the range. */
    from: dateStringSchema,
    to: dateStringSchema,
    /** The user's local date: "today", overdue and streaks are counted from it. */
    today: dateStringSchema,
    /** The user's IANA time zone, for the hour-of-day pattern. UTC when left out. */
    tz: z.string().max(64).refine(isTimeZone, 'Unknown time zone').optional(),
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
/** Of a set of tasks, how many are done. `rate` is 0–1, null when the set is empty. */
const completionRateSchema = z.object({
  done: count,
  total: count,
  rate: z.number().min(0).max(1).nullable(),
});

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
    /** Of the tasks due in the range, how many are done. */
    completion_rate: completionRateSchema,
    /** Time tracked in the range. */
    tracked_seconds: count,
  }),
  /** Pomodoro focus in the range. A session stopped early adds its time, but is not a session. */
  focus: z.object({ sessions: count, seconds: count }),
  /** The same numbers for the range of equal length that ends the day before `from`. */
  previous: z.object({
    from: dateStringSchema,
    to: dateStringSchema,
    completed: count,
    completion_rate: completionRateSchema,
    tracked_seconds: count,
    focus_sessions: count,
  }),
  /** One row per day of the range, oldest first, days with nothing included. */
  per_day: z.array(z.object({ date: dateStringSchema, completed: count, tracked_seconds: count })),
  /** Tasks completed on each of the last `STATS_HEATMAP_DAYS` days up to today, oldest first. */
  heatmap: z.array(z.object({ date: dateStringSchema, completed: count })),
  /** When tasks get completed, over the last `STATS_PATTERN_DAYS` days up to today. */
  patterns: z.object({
    from: dateStringSchema,
    to: dateStringSchema,
    /** Seven counts, Monday first, by the local day the task was completed on. */
    by_weekday: z.array(count).length(7),
    /** Twenty-four counts, hour 0 first, by the hour of completion in the query's time zone. */
    by_hour: z.array(count).length(24),
  }),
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
