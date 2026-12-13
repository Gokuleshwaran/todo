import type { Recurrence } from '@todo/shared';
import {
  addDays,
  addMonths,
  differenceInCalendarDays,
  format,
  getDate,
  getDay,
  getDaysInMonth,
  isAfter,
  parseISO,
  setDate,
  startOfMonth,
  startOfWeek,
} from 'date-fns';

/**
 * Ties a rule to the due date it was set with: a monthly rule remembers the
 * day of the month (so the 31st survives February); other rules carry none.
 */
export function anchorRule(rule: Recurrence, dueDate: string): Recurrence {
  const { month_day: _unused, ...rest } = rule;
  return rule.freq === 'monthly' ? { ...rest, month_day: Number(dueDate.slice(8, 10)) } : rest;
}

const ISO_DATE = 'yyyy-MM-dd';
/** Far more steps than any real rule needs; only guards against an endless loop. */
const MAX_STEPS = 5000;

/**
 * The next due date of a repeating task.
 *
 * `baseDate` is the due date of the occurrence being completed and `today`
 * the user's local day, both `YYYY-MM-DD`. The result follows the rule's
 * rhythm counted from `baseDate` and is always after both `baseDate` and
 * `today`, so completing an overdue task does not create another overdue one.
 */
export function nextOccurrence(baseDate: string, rule: Recurrence, today: string): string {
  const base = parseISO(baseDate);
  const current = parseISO(today);
  // The result must be later than this day.
  const floor = isAfter(current, base) ? current : base;

  switch (rule.freq) {
    case 'daily':
      return format(stepPast(base, floor, rule.interval), ISO_DATE);

    case 'weekly': {
      if (!rule.weekdays || rule.weekdays.length === 0) {
        // Same weekday as the due date, every N weeks.
        return format(stepPast(base, floor, rule.interval * 7), ISO_DATE);
      }
      // Weeks (starting Sunday) are counted from the week of the base date;
      // only every Nth week is "on", and within it only the chosen weekdays.
      const baseWeek = startOfWeek(base);
      for (let offset = 1; offset <= rule.interval * 7 + 7; offset += 1) {
        const day = addDays(floor, offset);
        const weeks = Math.round(differenceInCalendarDays(startOfWeek(day), baseWeek) / 7);
        if (weeks % rule.interval === 0 && rule.weekdays.includes(getDay(day))) {
          return format(day, ISO_DATE);
        }
      }
      throw new Error('No weekly occurrence found');
    }

    case 'monthly': {
      const targetDay = rule.month_day ?? getDate(base);
      const firstOfBaseMonth = startOfMonth(base);
      for (let step = 1; step <= MAX_STEPS; step += 1) {
        const month = addMonths(firstOfBaseMonth, step * rule.interval);
        // Short months fall back to their last day.
        const day = setDate(month, Math.min(targetDay, getDaysInMonth(month)));
        if (isAfter(day, floor)) return format(day, ISO_DATE);
      }
      throw new Error('No monthly occurrence found');
    }
  }
}

/** Steps from `base` in jumps of `days` until the date is after `floor`. */
function stepPast(base: Date, floor: Date, days: number): Date {
  const behind = differenceInCalendarDays(floor, base);
  const jumps = Math.floor(behind / days) + 1;
  return addDays(base, jumps * days);
}
