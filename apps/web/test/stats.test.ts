import type { Stats } from '@todo/shared';
import { describe, expect, it } from 'vitest';
import {
  busiest,
  describeDelta,
  describeRange,
  formatRate,
  goalProgress,
  heatLevel,
  heatmapWeeks,
  hourLabel,
  isEmptyStats,
  isQuietPeriod,
  pluralize,
  previousPeriodLabel,
  projectRows,
  rangeDates,
  rangeError,
  rangeLength,
  rateDelta,
  shiftRange,
} from '../src/lib/stats';

const empty: Stats = {
  from: '2026-12-08',
  to: '2026-12-14',
  summary: {
    completed_in_range: 0,
    completed_today: 0,
    open: 0,
    overdue: 0,
    streak_days: 0,
    longest_streak: 0,
    completion_rate: { done: 0, total: 0, rate: null },
    tracked_seconds: 0,
  },
  per_day: [{ date: '2026-12-14', completed: 0, tracked_seconds: 0 }],
  focus: { sessions: 0, seconds: 0 },
  previous: {
    from: '2026-12-01',
    to: '2026-12-07',
    completed: 0,
    completion_rate: { done: 0, total: 0, rate: null },
    tracked_seconds: 0,
    focus_sessions: 0,
  },
  heatmap: [{ date: '2026-12-14', completed: 0 }],
  patterns: {
    from: '2026-09-16',
    to: '2026-12-14',
    by_weekday: [0, 0, 0, 0, 0, 0, 0],
    by_hour: Array.from({ length: 24 }, () => 0),
  },
  per_project: [],
};
const withSummary = (patch: Partial<Stats['summary']>): Stats => ({
  ...empty,
  summary: { ...empty.summary, ...patch },
});

describe('rangeDates', () => {
  it('ends on today and counts today as one of the days', () => {
    expect(rangeDates('7d', '2026-12-14')).toEqual({ from: '2026-12-08', to: '2026-12-14' });
    expect(rangeDates('30d', '2026-12-14')).toEqual({ from: '2026-11-15', to: '2026-12-14' });
  });

  it('starts "this month" on the first, also on the first itself', () => {
    expect(rangeDates('month', '2026-12-14')).toEqual({ from: '2026-12-01', to: '2026-12-14' });
    expect(rangeDates('month', '2027-03-01')).toEqual({ from: '2027-03-01', to: '2027-03-01' });
  });

  it('crosses a year boundary', () => {
    expect(rangeDates('7d', '2027-01-03')).toEqual({ from: '2026-12-28', to: '2027-01-03' });
  });
});

describe('isEmptyStats', () => {
  it('is true only when there is nothing to show', () => {
    expect(isEmptyStats(empty)).toBe(true);
    expect(isEmptyStats(withSummary({ open: 1 }))).toBe(false);
    expect(isEmptyStats(withSummary({ tracked_seconds: 60 }))).toBe(false);
    expect(isEmptyStats(withSummary({ longest_streak: 2 }))).toBe(false);
    expect(isEmptyStats({ ...empty, heatmap: [{ date: '2026-12-14', completed: 1 }] })).toBe(false);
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

describe('projectRows', () => {
  const projects: Stats['per_project'] = [
    { project_id: null, name: 'No project', color: '#64748b', completed: 5, tracked_seconds: 0 },
    {
      project_id: '11111111-1111-4111-8111-111111111111',
      name: 'Work',
      color: '#3b82f6',
      completed: 1,
      tracked_seconds: 3600,
    },
    {
      project_id: '22222222-2222-4222-8222-222222222222',
      name: 'Home',
      color: '#22c55e',
      completed: 0,
      tracked_seconds: 600,
    },
  ];

  it('sorts by the chosen measure, largest first, and leaves out zeroes', () => {
    expect(projectRows(projects, 'time').map((row) => [row.name, row.value])).toEqual([
      ['Work', 3600],
      ['Home', 600],
    ]);
    expect(projectRows(projects, 'completed').map((row) => [row.name, row.value])).toEqual([
      ['No project', 5],
      ['Work', 1],
    ]);
  });
});

describe('isQuietPeriod', () => {
  it('is true only when nothing happened in the range', () => {
    expect(isQuietPeriod(empty)).toBe(true);
    // Open tasks and an old streak say nothing about the range.
    expect(isQuietPeriod(withSummary({ open: 4, longest_streak: 9 }))).toBe(true);
    expect(isQuietPeriod(withSummary({ completed_in_range: 1 }))).toBe(false);
    expect(isQuietPeriod(withSummary({ tracked_seconds: 60 }))).toBe(false);
    expect(isQuietPeriod(withSummary({ completion_rate: { done: 0, total: 2, rate: 0 } }))).toBe(
      false,
    );
    expect(isQuietPeriod({ ...empty, focus: { sessions: 1, seconds: 1500 } })).toBe(false);
  });
});

describe('goalProgress', () => {
  it('has no progress to show without a goal', () => {
    expect(goalProgress(3, null)).toEqual({ ratio: 0, met: false, remaining: null });
  });

  it('fills up towards the goal and stops at full', () => {
    expect(goalProgress(0, 5)).toEqual({ ratio: 0, met: false, remaining: 5 });
    expect(goalProgress(3, 5)).toEqual({ ratio: 0.6, met: false, remaining: 2 });
    expect(goalProgress(5, 5)).toEqual({ ratio: 1, met: true, remaining: 0 });
    expect(goalProgress(8, 5)).toEqual({ ratio: 1, met: true, remaining: 0 });
  });
});

describe('comparison with the previous period', () => {
  it('counts both ends of a range and names the period before it', () => {
    expect(rangeLength('2026-12-08', '2026-12-14')).toBe(7);
    expect(rangeLength('2026-12-14', '2026-12-14')).toBe(1);
    expect(previousPeriodLabel('2026-12-01', '2026-12-07')).toBe('previous 7 days');
    expect(previousPeriodLabel('2026-12-13', '2026-12-13')).toBe('previous day');
  });

  it('gives a signed change with its direction', () => {
    expect(describeDelta(12, 8)).toEqual({ direction: 'up', text: '+4' });
    expect(describeDelta(3, 8)).toEqual({ direction: 'down', text: '−5' });
    expect(describeDelta(0, 0)).toEqual({ direction: 'same', text: 'No change' });
    expect(describeDelta(90, 10, (size) => `${size}m`)).toEqual({ direction: 'up', text: '+80m' });
  });

  it('compares rates in percentage points, and only when both periods have one', () => {
    expect(rateDelta(0.75, 0.5)).toEqual({ direction: 'up', text: '+25 pts' });
    expect(rateDelta(0.5, 0.51)).toEqual({ direction: 'down', text: '−1 pt' });
    expect(rateDelta(0.5, 0.5)).toEqual({ direction: 'same', text: 'No change' });
    expect(rateDelta(null, 0.5)).toBeNull();
    expect(rateDelta(0.5, null)).toBeNull();
  });
});

describe('heatmap', () => {
  it('gives nothing level 0 and the busiest day the top level', () => {
    expect(heatLevel(0, 8)).toBe(0);
    expect(heatLevel(0, 0)).toBe(0);
    expect(heatLevel(1, 8)).toBe(1);
    expect(heatLevel(2, 8)).toBe(1);
    expect(heatLevel(3, 8)).toBe(2);
    expect(heatLevel(6, 8)).toBe(3);
    expect(heatLevel(8, 8)).toBe(4);
    // A single task on the best day is still the busiest day.
    expect(heatLevel(1, 1)).toBe(4);
  });

  it('lays the days out in weeks from Monday, padding a week that starts or ends midway', () => {
    // Wednesday 9 Dec to Monday 14 Dec 2026.
    const days = ['09', '10', '11', '12', '13', '14'].map((d, index) => ({
      date: `2026-12-${d}`,
      completed: index,
    }));

    const weeks = heatmapWeeks(days);

    expect(weeks).toHaveLength(2);
    expect(weeks[0]!.map((cell) => cell?.date.slice(8) ?? null)).toEqual([
      null,
      null,
      '09',
      '10',
      '11',
      '12',
      '13',
    ]);
    expect(weeks[1]!.map((cell) => cell?.date.slice(8) ?? null)).toEqual([
      '14',
      null,
      null,
      null,
      null,
      null,
      null,
    ]);
  });

  it('fits 126 days in 18 or 19 columns', () => {
    const days = Array.from({ length: 126 }, (_, index) => ({
      date: new Date(Date.UTC(2026, 7, 11 + index)).toISOString().slice(0, 10),
      completed: 0,
    }));
    expect(heatmapWeeks(days)).toHaveLength(19);
    expect(heatmapWeeks(days.slice(0, 7)).length).toBe(2);
  });
});

describe('patterns', () => {
  it('finds the busiest position, the first one on a tie, and none when all are zero', () => {
    expect(busiest([0, 3, 7, 2])).toBe(2);
    expect(busiest([4, 4, 1])).toBe(0);
    expect(busiest([0, 0, 0])).toBeNull();
    expect(busiest([])).toBeNull();
  });

  it('writes hours on a 12-hour clock', () => {
    expect(hourLabel(0)).toBe('12 am');
    expect(hourLabel(9)).toBe('9 am');
    expect(hourLabel(12)).toBe('12 pm');
    expect(hourLabel(18)).toBe('6 pm');
    expect(hourLabel(23)).toBe('11 pm');
  });
});

describe('custom range', () => {
  const TODAY = '2026-12-14';

  it('accepts a range that ends today or earlier and is at most 366 days', () => {
    expect(rangeError('2026-12-01', TODAY, TODAY)).toBeNull();
    expect(rangeError(TODAY, TODAY, TODAY)).toBeNull();
    expect(rangeError('2025-12-14', TODAY, TODAY)).toBeNull();
  });

  it('says what is wrong with a range that cannot be shown', () => {
    expect(rangeError('', TODAY, TODAY)).toBe('Pick both dates.');
    expect(rangeError('2026-02-30', TODAY, TODAY)).toBe('Pick both dates.');
    expect(rangeError('2026-12-10', '2026-12-09', TODAY)).toBe(
      'The range must start on or before its last day.',
    );
    expect(rangeError('2026-12-10', '2026-12-15', TODAY)).toBe(
      'The range cannot end in the future.',
    );
    expect(rangeError('2025-12-13', TODAY, TODAY)).toBe('The range can be at most 366 days.');
  });

  it('steps back and forward by the length of the range', () => {
    const week = { from: '2026-12-01', to: '2026-12-07' };
    expect(shiftRange(week, -1, TODAY)).toEqual({ from: '2026-11-24', to: '2026-11-30' });
    expect(shiftRange(week, 1, TODAY)).toEqual({ from: '2026-12-08', to: '2026-12-14' });
    expect(shiftRange({ from: TODAY, to: TODAY }, -1, TODAY)).toEqual({
      from: '2026-12-13',
      to: '2026-12-13',
    });
  });

  it('does not step past today, and keeps the length when it would', () => {
    expect(shiftRange({ from: '2026-12-05', to: '2026-12-11' }, 1, TODAY)).toEqual({
      from: '2026-12-08',
      to: '2026-12-14',
    });
  });

  it('writes a range in words', () => {
    expect(describeRange('2026-12-01', '2026-12-14')).toBe('1 Dec to 14 Dec 2026');
    expect(describeRange('2026-12-14', '2026-12-14')).toBe('14 Dec 2026');
    expect(describeRange('2026-12-20', '2027-01-05')).toBe('20 Dec 2026 to 5 Jan 2027');
  });
});
