import type { Stats } from '@todo/shared';
import { describe, expect, it } from 'vitest';
import { completedInPeriod, formatRate, isEmptyStats, pluralize } from '../src/lib/stats';

const empty: Stats = {
  from: '2026-12-08',
  to: '2026-12-14',
  days: 7,
  completed_per_day: [
    { date: '2026-12-13', count: 0 },
    { date: '2026-12-14', count: 0 },
  ],
  completed_per_week: [{ week_start: '2026-12-14', count: 0 }],
  streak: { current: 0, longest: 0 },
  completion_rate: { done: 0, total: 0, rate: null },
  total_seconds: 0,
  time_by_project: [],
};

describe('isEmptyStats', () => {
  it('is true only when there is nothing to show', () => {
    expect(isEmptyStats(empty)).toBe(true);
    expect(isEmptyStats({ ...empty, total_seconds: 60 })).toBe(false);
    expect(isEmptyStats({ ...empty, streak: { current: 0, longest: 2 } })).toBe(false);
    expect(isEmptyStats({ ...empty, completion_rate: { done: 0, total: 1, rate: 0 } })).toBe(false);
  });
});

describe('completedInPeriod', () => {
  it('adds up the days', () => {
    expect(completedInPeriod(empty)).toBe(0);
    expect(
      completedInPeriod({
        ...empty,
        completed_per_day: [
          { date: '2026-12-13', count: 2 },
          { date: '2026-12-14', count: 3 },
        ],
      }),
    ).toBe(5);
  });
});

describe('formatRate and pluralize', () => {
  it('shows a whole percentage, or a dash without tasks', () => {
    expect(formatRate(null)).toBe('–');
    expect(formatRate(0)).toBe('0%');
    expect(formatRate(2 / 3)).toBe('67%');
    expect(formatRate(1)).toBe('100%');
  });

  it('picks the singular for one', () => {
    expect(pluralize(1, 'day')).toBe('1 day');
    expect(pluralize(0, 'day')).toBe('0 days');
    expect(pluralize(3, 'task')).toBe('3 tasks');
  });
});
