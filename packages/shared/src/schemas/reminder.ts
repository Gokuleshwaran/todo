import { z } from 'zod';
import { dateStringSchema, timeStringSchema } from './task';

/** A moment in time with its offset, such as `2026-12-14T09:30:00.000Z`. */
export const timestampSchema = z.iso.datetime({
  offset: true,
  message: 'Use an ISO date and time with a time zone',
});

export const dueRemindersQuerySchema = z.object({
  /** The current time in the browser. */
  now: timestampSchema,
});

/** A task whose reminder time has come and has not been shown yet. */
export const reminderSchema = z.object({
  id: z.uuid(),
  title: z.string(),
  remind_at: z.string(),
  due_date: dateStringSchema.nullable(),
  due_time: timeStringSchema.nullable(),
});

export const reminderAckSchema = z.object({
  /** True for the one caller that may show the reminder; false when another tab already did. */
  acknowledged: z.boolean(),
});

export type DueRemindersQuery = z.infer<typeof dueRemindersQuerySchema>;
export type Reminder = z.infer<typeof reminderSchema>;
export type ReminderAck = z.infer<typeof reminderAckSchema>;
