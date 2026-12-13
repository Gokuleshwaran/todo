import type { Recurrence } from '@todo/shared';

/**
 * Ties a rule to the due date it was set with: a monthly rule remembers the
 * day of the month (so the 31st survives February); other rules carry none.
 */
export function anchorRule(rule: Recurrence, dueDate: string): Recurrence {
  const { month_day: _unused, ...rest } = rule;
  return rule.freq === 'monthly' ? { ...rest, month_day: Number(dueDate.slice(8, 10)) } : rest;
}
