import type { MyDaySuggestion } from '@todo/shared';
import { shiftDays } from './calendar';
import { dayHeading } from './dates';

/** Why a task is suggested, in words: "From yesterday", "Overdue" or "Due today". */
export function suggestionLabel(suggestion: MyDaySuggestion, today: string): string {
  switch (suggestion.reason) {
    case 'overdue':
      return 'Overdue';
    case 'due_today':
      return 'Due today';
    case 'carried_over': {
      const planned = suggestion.task.my_day_date;
      if (!planned || planned === shiftDays(today, -1)) return 'From yesterday';
      return `From ${dayHeading(planned)}`;
    }
  }
}
