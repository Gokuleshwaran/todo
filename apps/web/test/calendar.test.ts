import { describe, expect, it } from 'vitest';
import type { Task } from '@todo/shared';
import {
  isSameMonth,
  monthGrid,
  monthTitle,
  shiftDays,
  shiftMonth,
  tasksByDay,
  weekDays,
  weekTitle,
} from '../src/lib/calendar';

describe('monthGrid', () => {
  it('covers whole weeks starting on Monday', () => {
    // December 2026 starts on a Tuesday and ends on a Thursday.
    const weeks = monthGrid('2026-12-14');

    expect(weeks).toHaveLength(5);
    expect(weeks.every((week) => week.length === 7)).toBe(true);
    expect(weeks[0]?.[0]).toBe('2026-11-30');
    expect(weeks[4]?.[6]).toBe('2027-01-03');
  });

  it('needs six weeks for some months and four for others', () => {
    // August 2026 starts on a Saturday.
    expect(monthGrid('2026-08-01')).toHaveLength(6);
    // February 2027 is exactly Monday 1st to Sunday 28th.
    const february = monthGrid('2027-02-10');
    expect(february).toHaveLength(4);
    expect(february[0]?.[0]).toBe('2027-02-01');
  });
});

describe('weekDays', () => {
  it('returns Monday to Sunday of the week', () => {
    expect(weekDays('2026-12-16')).toEqual([
      '2026-12-14',
      '2026-12-15',
      '2026-12-16',
      '2026-12-17',
      '2026-12-18',
      '2026-12-19',
      '2026-12-20',
    ]);
    // A Sunday belongs to the week that started the Monday before.
    expect(weekDays('2026-12-20')[0]).toBe('2026-12-14');
  });
});

describe('navigation helpers', () => {
  it('moves by month and by days', () => {
    expect(shiftMonth('2026-12-31', 1)).toBe('2027-01-01');
    expect(shiftMonth('2026-12-14', -1)).toBe('2026-11-01');
    expect(shiftDays('2026-12-28', 7)).toBe('2027-01-04');
    expect(shiftDays('2026-12-14', -7)).toBe('2026-12-07');
  });

  it('builds titles', () => {
    expect(monthTitle('2026-12-14')).toBe('December 2026');
    expect(weekTitle('2026-12-16')).toBe('14 – 20 Dec 2026');
    expect(weekTitle('2026-12-29')).toBe('28 Dec – 3 Jan 2027');
    expect(isSameMonth('2026-12-01', '2026-12-31')).toBe(true);
    expect(isSameMonth('2026-12-31', '2027-01-01')).toBe(false);
  });
});

describe('tasksByDay', () => {
  const task = (id: string, due_date: string | null, due_time: string | null = null) =>
    ({ id, due_date, due_time }) as Task;

  it('groups by due date, tasks without a time first, then by time', () => {
    const byDay = tasksByDay([
      task('late', '2026-12-14', '16:00:00'),
      task('early', '2026-12-14', '09:00:00'),
      task('any', '2026-12-14'),
      task('other', '2026-12-15'),
      task('none', null),
    ]);

    expect(byDay.get('2026-12-14')?.map((item) => item.id)).toEqual(['any', 'early', 'late']);
    expect(byDay.get('2026-12-15')?.map((item) => item.id)).toEqual(['other']);
    expect(byDay.size).toBe(2);
  });
});
