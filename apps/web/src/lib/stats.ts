import { STATS_MAX_RANGE_DAYS, type Stats } from '@todo/shared';
import { differenceInCalendarDays, format, getDay, isValid, parseISO } from 'date-fns';
import { shiftDays } from './calendar';

export const STATS_RANGES = ['7d', '30d', 'month'] as const;
export type StatsRange = (typeof STATS_RANGES)[number];

/** A preset, or "custom" for dates picked by hand. */
export type RangeChoice = StatsRange | 'custom';

export interface DateRange {
  from: string;
  to: string;
}

export const STATS_RANGE_LABELS: Record<RangeChoice, string> = {
  '7d': 'Last 7 days',
  '30d': 'Last 30 days',
  month: 'This month',
  custom: 'Custom range',
};

/** The same choices on a button, short enough for a phone. */
export const STATS_RANGE_SHORT_LABELS: Record<RangeChoice, string> = {
  '7d': '7 days',
  '30d': '30 days',
  month: 'Month',
  custom: 'Custom',
};

/** The same ranges inside a sentence, such as "No time tracked in the last 7 days". */
export const STATS_RANGE_PHRASES: Record<RangeChoice, string> = {
  '7d': 'the last 7 days',
  '30d': 'the last 30 days',
  month: 'this month',
  custom: 'the selected period',
};

/** First and last day of a range that ends on `today` (`YYYY-MM-DD`). */
export function rangeDates(range: StatsRange, today: string): DateRange {
  if (range === 'month') return { from: `${today.slice(0, 8)}01`, to: today };
  return { from: shiftDays(today, range === '7d' ? -6 : -29), to: today };
}

/** True when the account has nothing at all to show yet. */
export function isEmptyStats(stats: Stats): boolean {
  const { summary } = stats;
  return (
    summary.open === 0 &&
    summary.longest_streak === 0 &&
    summary.completed_in_range === 0 &&
    summary.completion_rate.total === 0 &&
    summary.tracked_seconds === 0 &&
    stats.heatmap.every((day) => day.completed === 0)
  );
}

/** A 0–1 share as a whole percentage, or a dash when there is nothing to divide by. */
export function formatRate(rate: number | null): string {
  return rate === null ? '–' : `${Math.round(rate * 100)}%`;
}

export function pluralize(count: number, singular: string, plural = `${singular}s`): string {
  return `${count} ${count === 1 ? singular : plural}`;
}

export type ProjectMeasure = 'time' | 'completed';
type ProjectRow = Stats['per_project'][number];

/** The projects that have something to show for a measure, largest first, with that value. */
export function projectRows(
  projects: ProjectRow[],
  measure: ProjectMeasure,
): (ProjectRow & { value: number })[] {
  return projects
    .map((row) => ({ ...row, value: measure === 'time' ? row.tracked_seconds : row.completed }))
    .filter((row) => row.value > 0)
    .sort((a, b) => b.value - a.value || a.name.localeCompare(b.name));
}

/** True when the selected range has nothing completed, due, tracked or focused on. */
export function isQuietPeriod(stats: Stats): boolean {
  const { summary } = stats;
  return (
    summary.completed_in_range === 0 &&
    summary.completion_rate.total === 0 &&
    summary.tracked_seconds === 0 &&
    stats.focus.sessions === 0
  );
}

export interface GoalProgress {
  /** How far towards the goal, 0–1; 0 without a goal. */
  ratio: number;
  met: boolean;
  /** Tasks still to complete; null without a goal. */
  remaining: number | null;
}

/** Today's progress towards the daily goal. */
export function goalProgress(done: number, goal: number | null): GoalProgress {
  if (goal === null) return { ratio: 0, met: false, remaining: null };
  return {
    ratio: Math.min(1, Math.max(0, done) / goal),
    met: done >= goal,
    remaining: Math.max(0, goal - done),
  };
}

/** Days from `from` to `to`, both included. */
export function rangeLength(from: string, to: string): number {
  return differenceInCalendarDays(parseISO(to), parseISO(from)) + 1;
}

/** What a period is compared with, such as "previous 7 days". */
export function previousPeriodLabel(from: string, to: string): string {
  const days = rangeLength(from, to);
  return days === 1 ? 'previous day' : `previous ${days} days`;
}

export interface Delta {
  direction: 'up' | 'down' | 'same';
  /** The signed change, such as "+4", or "No change". */
  text: string;
}

/** The change from `previous` to `current`; `format` writes the size of the change. */
export function describeDelta(
  current: number,
  previous: number,
  format: (size: number) => string = String,
): Delta {
  const change = current - previous;
  if (change === 0) return { direction: 'same', text: 'No change' };
  return {
    direction: change > 0 ? 'up' : 'down',
    text: `${change > 0 ? '+' : '−'}${format(Math.abs(change))}`,
  };
}

/** The change of a 0–1 rate in percentage points; null when either period has no rate. */
export function rateDelta(current: number | null, previous: number | null): Delta | null {
  if (current === null || previous === null) return null;
  return describeDelta(
    Math.round(current * 100),
    Math.round(previous * 100),
    (size) => `${size} ${size === 1 ? 'pt' : 'pts'}`,
  );
}

/** Colour steps of the heatmap above "nothing". */
export const HEAT_LEVELS = 4;

/** Which colour step a day gets: 0 for nothing, up to `HEAT_LEVELS` for the busiest day. */
export function heatLevel(count: number, max: number): number {
  if (count <= 0 || max <= 0) return 0;
  return Math.min(HEAT_LEVELS, Math.ceil((count / max) * HEAT_LEVELS));
}

type HeatmapDay = Stats['heatmap'][number];

/** Monday is 0, Sunday is 6. */
export function weekdayIndex(date: string): number {
  return (getDay(parseISO(date)) + 6) % 7;
}

/**
 * The heatmap's days as columns of one week each, Monday at the top. The first
 * and last column are padded with null where the series starts or ends mid-week.
 */
export function heatmapWeeks(days: readonly HeatmapDay[]): (HeatmapDay | null)[][] {
  const weeks: (HeatmapDay | null)[][] = [];
  for (const item of days) {
    const row = weekdayIndex(item.date);
    if (weeks.length === 0 || row === 0) {
      weeks.push(Array.from({ length: 7 }, () => null));
    }
    weeks[weeks.length - 1]![row] = item;
  }
  return weeks;
}

export const WEEKDAY_NAMES = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

/** The position of the largest value, the first one on a tie; null when all are zero. */
export function busiest(values: readonly number[]): number | null {
  let top: number | null = null;
  values.forEach((value, index) => {
    if (value > 0 && (top === null || value > (values[top] ?? 0))) top = index;
  });
  return top;
}

/** An hour of the day (0–23) on a 12-hour clock, such as "9 am" or "12 pm". */
export function hourLabel(hour: number): string {
  const onClock = hour % 12 === 0 ? 12 : hour % 12;
  return `${onClock} ${hour % 24 < 12 ? 'am' : 'pm'}`;
}

const isDate = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value) && isValid(parseISO(value));

/** What is wrong with a hand-picked range, or null when it can be shown. */
export function rangeError(from: string, to: string, today: string): string | null {
  if (!isDate(from) || !isDate(to)) return 'Pick both dates.';
  if (from > to) return 'The range must start on or before its last day.';
  if (to > today) return 'The range cannot end in the future.';
  if (rangeLength(from, to) > STATS_MAX_RANGE_DAYS) {
    return `The range can be at most ${STATS_MAX_RANGE_DAYS} days.`;
  }
  return null;
}

/**
 * The range moved back (-1) or forward (1) by its own length. Moving forward
 * stops at `today`, keeping the length.
 */
export function shiftRange(range: DateRange, direction: -1 | 1, today: string): DateRange {
  const days = rangeLength(range.from, range.to);
  const to = shiftDays(range.to, direction * days);
  if (to > today) return { from: shiftDays(today, -(days - 1)), to: today };
  return { from: shiftDays(range.from, direction * days), to };
}

/** A range in words, such as "1 Dec to 14 Dec 2026". */
export function describeRange(from: string, to: string): string {
  const end = format(parseISO(to), 'd MMM yyyy');
  if (from === to) return end;
  const sameYear = from.slice(0, 4) === to.slice(0, 4);
  return `${format(parseISO(from), sameYear ? 'd MMM' : 'd MMM yyyy')} to ${end}`;
}
