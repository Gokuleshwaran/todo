import { describe, expect, it } from 'vitest';
import type { MyDaySuggestion } from '@todo/shared';
import { suggestionLabel } from '../src/lib/myDay';

const suggestion = (reason: MyDaySuggestion['reason'], my_day_date: string | null = null) =>
  ({ reason, task: { my_day_date } }) as MyDaySuggestion;

describe('suggestionLabel', () => {
  it('says why a task is suggested', () => {
    expect(suggestionLabel(suggestion('overdue'), '2026-12-14')).toBe('Overdue');
    expect(suggestionLabel(suggestion('due_today'), '2026-12-14')).toBe('Due today');
    expect(suggestionLabel(suggestion('carried_over', '2026-12-13'), '2026-12-14')).toBe(
      'From yesterday',
    );
    expect(suggestionLabel(suggestion('carried_over', '2026-12-11'), '2026-12-14')).toBe(
      'From Fri 11 Dec',
    );
  });
});
