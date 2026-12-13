import { z } from 'zod';
import { dateStringSchema, taskSchema } from './task';

export const myDayQuerySchema = z.object({
  /** The user's local date. */
  today: dateStringSchema,
});

/** The plan for one day, as returned by `GET /my-day`. */
export const myDaySchema = z.object({
  /** Tasks planned for today, finished ones included. */
  tasks: z.array(taskSchema),
  /** Time tracked today, over all tasks. */
  tracked_seconds: z.number().int().min(0),
});

export type MyDayQuery = z.infer<typeof myDayQuerySchema>;
export type MyDay = z.infer<typeof myDaySchema>;
