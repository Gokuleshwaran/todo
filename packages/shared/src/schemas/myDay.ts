import { z } from 'zod';
import { dateStringSchema, taskSchema } from './task';

export const myDayQuerySchema = z.object({
  /** The user's local date. */
  today: dateStringSchema,
});

/** Why a task is offered for today's plan. */
export const myDaySuggestionReasonSchema = z.enum(['carried_over', 'overdue', 'due_today']);

export const myDaySuggestionSchema = z.object({
  task: taskSchema,
  reason: myDaySuggestionReasonSchema,
});

/** The plan for one day, as returned by `GET /my-day`. */
export const myDaySchema = z.object({
  /** Tasks planned for today, finished ones included. */
  tasks: z.array(taskSchema),
  /** Open tasks worth adding: left over from an earlier My Day, overdue, or due today. */
  suggestions: z.array(myDaySuggestionSchema),
  /** Time tracked today, over all tasks. */
  tracked_seconds: z.number().int().min(0),
});

export type MyDayQuery = z.infer<typeof myDayQuerySchema>;
export type MyDaySuggestionReason = z.infer<typeof myDaySuggestionReasonSchema>;
export type MyDaySuggestion = z.infer<typeof myDaySuggestionSchema>;
export type MyDay = z.infer<typeof myDaySchema>;
