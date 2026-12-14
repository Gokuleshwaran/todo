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

describe('overdue helpers', () => {
  it('says how long ago an overdue date was', async () => {
    const { overdueLabel } = await import('../src/lib/dates');
    expect(overdueLabel('2026-12-13', '2026-12-14')).toBe('Yesterday');
    expect(overdueLabel('2026-12-12', '2026-12-14')).toBe('2 days ago');
    expect(overdueLabel('2026-11-30', '2026-12-14')).toBe('14 days ago');
    expect(overdueLabel('2025-12-14', '2026-12-14')).toBe('365 days ago');
  });

  it('puts the overdue count in front of the page title, once', async () => {
    const { titleWithOverdue } = await import('../src/lib/dates');
    expect(titleWithOverdue('Today · Daily Work Todo', 3)).toBe('(3) Today · Daily Work Todo');
    expect(titleWithOverdue('(3) Today · Daily Work Todo', 5)).toBe('(5) Today · Daily Work Todo');
    expect(titleWithOverdue('(3) Today · Daily Work Todo', 0)).toBe('Today · Daily Work Todo');
    expect(titleWithOverdue('Today', 0)).toBe('Today');
  });

  it('knows how long it is until the date changes', async () => {
    const { msUntilTomorrow } = await import('../src/lib/dates');
    expect(msUntilTomorrow(new Date(2026, 11, 14, 23, 59, 0))).toBe(61_000);
    expect(msUntilTomorrow(new Date(2026, 11, 14, 0, 0, 0))).toBe(86_401_000);
  });
});
