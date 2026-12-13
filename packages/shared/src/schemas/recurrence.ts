import { z } from 'zod';

export const RECURRENCE_MAX_INTERVAL = 365;

export const recurrenceFreqSchema = z.enum(['daily', 'weekly', 'monthly']);

/**
 * A repeat rule, stored in `tasks.recurrence`.
 * - `interval`: every N days / weeks / months.
 * - `weekdays`: weekly only; 0 = Sunday … 6 = Saturday. Without it the task
 *   repeats on the weekday of its due date.
 * - `month_day`: monthly only; the day of the month the series started on.
 *   The API sets it from the due date, so a task due on the 31st returns to
 *   the 31st after a shorter month.
 */
export const recurrenceSchema = z
  .object({
    freq: recurrenceFreqSchema,
    interval: z.number().int().min(1).max(RECURRENCE_MAX_INTERVAL),
    weekdays: z
      .array(z.number().int().min(0).max(6))
      .min(1, 'Pick at least one weekday')
      .transform((days) => [...new Set(days)].sort((a, b) => a - b))
      .optional(),
    month_day: z.number().int().min(1).max(31).optional(),
  })
  .refine((rule) => rule.weekdays === undefined || rule.freq === 'weekly', {
    path: ['weekdays'],
    message: 'Weekdays only apply to a weekly repeat',
  })
  .refine((rule) => rule.month_day === undefined || rule.freq === 'monthly', {
    path: ['month_day'],
    message: 'month_day only applies to a monthly repeat',
  });

export type RecurrenceFreq = z.infer<typeof recurrenceFreqSchema>;
export type Recurrence = z.infer<typeof recurrenceSchema>;

export const WEEKDAY_SHORT_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

const UNITS: Record<RecurrenceFreq, string> = { daily: 'day', weekly: 'week', monthly: 'month' };

/** A readable summary of a rule, such as "Every 2 weeks on Mon, Wed". */
export function describeRecurrence(rule: Recurrence): string {
  const unit = UNITS[rule.freq];
  const every = rule.interval === 1 ? `Every ${unit}` : `Every ${rule.interval} ${unit}s`;

  if (rule.freq === 'weekly' && rule.weekdays && rule.weekdays.length > 0) {
    const days = [...rule.weekdays]
      .sort((a, b) => a - b)
      .map((day) => WEEKDAY_SHORT_NAMES[day])
      .join(', ');
    return `${every} on ${days}`;
  }
  return every;
}
