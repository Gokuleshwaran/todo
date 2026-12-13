import { describe, expect, it } from 'vitest';
import type { Recurrence } from '@todo/shared';
import { nextOccurrence } from '../src/services/recurrence';

// 2026-12-14 is a Monday.
const daily = (interval = 1): Recurrence => ({ freq: 'daily', interval });
const weekly = (interval = 1, weekdays?: number[]): Recurrence =>
  weekdays ? { freq: 'weekly', interval, weekdays } : { freq: 'weekly', interval };
const monthly = (interval = 1, monthDay?: number): Recurrence =>
  monthDay ? { freq: 'monthly', interval, month_day: monthDay } : { freq: 'monthly', interval };

describe('nextOccurrence', () => {
  it('daily: the day after', () => {
    expect(nextOccurrence('2026-12-14', daily(), '2026-12-14')).toBe('2026-12-15');
  });

  it('every N days', () => {
    expect(nextOccurrence('2026-12-14', daily(3), '2026-12-14')).toBe('2026-12-17');
  });

  it('weekly without weekdays keeps the weekday of the due date', () => {
    expect(nextOccurrence('2026-12-14', weekly(), '2026-12-14')).toBe('2026-12-21');
  });

  it('weekly with weekdays moves to the next chosen day', () => {
    const rule = weekly(1, [1, 3, 5]); // Mon, Wed, Fri
    expect(nextOccurrence('2026-12-14', rule, '2026-12-14')).toBe('2026-12-16');
    expect(nextOccurrence('2026-12-16', rule, '2026-12-16')).toBe('2026-12-18');
    expect(nextOccurrence('2026-12-18', rule, '2026-12-18')).toBe('2026-12-21');
  });

  it('every 2 weeks', () => {
    expect(nextOccurrence('2026-12-14', weekly(2), '2026-12-14')).toBe('2026-12-28');

    const rule = weekly(2, [1, 3]); // Mon, Wed in every second week
    expect(nextOccurrence('2026-12-14', rule, '2026-12-14')).toBe('2026-12-16');
    // After Wednesday the following week is skipped.
    expect(nextOccurrence('2026-12-16', rule, '2026-12-16')).toBe('2026-12-28');
  });

  it('monthly: same day next month, across a year end', () => {
    expect(nextOccurrence('2026-12-14', monthly(), '2026-12-14')).toBe('2027-01-14');
    expect(nextOccurrence('2026-12-14', monthly(2), '2026-12-14')).toBe('2027-02-14');
  });

  it('month-end: the 31st falls back to the last day of shorter months, then returns', () => {
    expect(nextOccurrence('2027-01-31', monthly(1, 31), '2027-01-31')).toBe('2027-02-28');
    expect(nextOccurrence('2027-02-28', monthly(1, 31), '2027-02-28')).toBe('2027-03-31');
    expect(nextOccurrence('2027-03-31', monthly(1, 31), '2027-03-31')).toBe('2027-04-30');
    // Leap year.
    expect(nextOccurrence('2028-01-31', monthly(1, 31), '2028-01-31')).toBe('2028-02-29');
    // Without month_day the day of the base date is used.
    expect(nextOccurrence('2027-01-31', monthly(), '2027-01-31')).toBe('2027-02-28');
  });

  it('overdue catch-up: the next date is after today and stays on the rhythm', () => {
    expect(nextOccurrence('2026-12-01', daily(), '2026-12-14')).toBe('2026-12-15');
    // 1, 4, 7, 10, 13, 16 ...
    expect(nextOccurrence('2026-12-01', daily(3), '2026-12-14')).toBe('2026-12-16');
    // Due on a Monday two weeks ago, completed on a Monday: not today, next Monday.
    expect(nextOccurrence('2026-11-30', weekly(), '2026-12-14')).toBe('2026-12-21');
    expect(nextOccurrence('2026-11-30', weekly(1, [1, 3]), '2026-12-14')).toBe('2026-12-16');
    // Every second week counted from the week of 30 Nov: 14 Dec week is "on".
    expect(nextOccurrence('2026-11-30', weekly(2, [1, 3]), '2026-12-17')).toBe('2026-12-28');
    expect(nextOccurrence('2026-09-10', monthly(), '2026-12-14')).toBe('2027-01-10');
  });

  it('completed early: the next date is still after the due date', () => {
    expect(nextOccurrence('2026-12-20', daily(), '2026-12-14')).toBe('2026-12-21');
    expect(nextOccurrence('2026-12-20', monthly(), '2026-12-14')).toBe('2027-01-20');
  });
});
