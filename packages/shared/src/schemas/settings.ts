import { z } from 'zod';

export const DAILY_TASK_GOAL_MIN = 1;
export const DAILY_TASK_GOAL_MAX = 50;

/** Tasks to complete per day; null means no goal. */
export const dailyTaskGoalSchema = z
  .number()
  .int('The goal must be a whole number')
  .min(DAILY_TASK_GOAL_MIN, `The goal must be at least ${DAILY_TASK_GOAL_MIN}`)
  .max(DAILY_TASK_GOAL_MAX, `The goal can be at most ${DAILY_TASK_GOAL_MAX}`)
  .nullable();

/** A user's settings, as returned by `GET /settings`. A user who never saved has the defaults. */
export const settingsSchema = z.object({
  daily_task_goal: dailyTaskGoalSchema,
});

/** The body of `PUT /settings`: every setting, as it should be after the save. */
export const saveSettingsSchema = settingsSchema;

export type Settings = z.infer<typeof settingsSchema>;
export type SaveSettingsInput = z.infer<typeof saveSettingsSchema>;
