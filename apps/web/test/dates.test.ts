import { describe, expect, it } from 'vitest';
import { dayHeading, daysFrom, localToday } from '@/lib/dates';

describe('date helpers', () => {
  it('formats the local day', () => {
    expect(localToday(new Date(2026, 11, 5, 23, 30))).toBe('2026-12-05');
  });

  it('lists consecutive days across a year end', () => {
    expect(daysFrom('2026-12-29', 5)).toEqual([
      '2026-12-29',
      '2026-12-30',
      '2026-12-31',
      '2027-01-01',
      '2027-01-02',
    ]);
  });

  it('builds a day heading', () => {
    expect(dayHeading('2026-12-15')).toBe('Tue 15 Dec');
  });
});
