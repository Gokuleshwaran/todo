import { z } from 'zod';
import { dateStringSchema, taskSchema } from './task';

export const REVIEW_NOTE_MAX_LENGTH = 20_000;

export const reviewDateParamsSchema = z.object({
  date: dateStringSchema,
});

export const saveReviewSchema = z.object({
  note: z.string().max(REVIEW_NOTE_MAX_LENGTH, 'The note is too long'),
});

/** The saved note of a day. */
export const reviewNoteSchema = z.object({
  review_date: dateStringSchema,
  note: z.string().nullable(),
  updated_at: z.string().nullable(),
});

/** One day in review, as returned by `GET /reviews/:date`. */
export const reviewSchema = reviewNoteSchema.extend({
  /** Tasks completed that day (`completed_on`). */
  completed_tasks: z.array(taskSchema),
  /** Tasks planned for that day in My Day that are still not done. */
  unfinished_my_day_tasks: z.array(taskSchema),
  /** Time tracked that day (`entry_date`), over all tasks. */
  total_seconds: z.number().int().min(0),
  /** The same time per task, most time first. */
  time_by_task: z.array(
    z.object({ task_id: z.string(), title: z.string(), seconds: z.number().int().min(0) }),
  ),
});

export type SaveReviewInput = z.infer<typeof saveReviewSchema>;
export type ReviewNote = z.infer<typeof reviewNoteSchema>;
export type Review = z.infer<typeof reviewSchema>;
