import type { Stats } from '@todo/shared';

/** True when there is nothing at all to chart yet. */
export function isEmptyStats(stats: Stats): boolean {
  return (
    stats.streak.longest === 0 &&
    stats.completion_rate.total === 0 &&
    stats.total_seconds === 0 &&
    stats.completed_per_week.every((week) => week.count === 0)
  );
}

/** Tasks completed in the period. */
export function completedInPeriod(stats: Stats): number {
  return stats.completed_per_day.reduce((total, day) => total + day.count, 0);
}

/** A 0–1 share as a whole percentage, or a dash when there is nothing to divide by. */
export function formatRate(rate: number | null): string {
  return rate === null ? '–' : `${Math.round(rate * 100)}%`;
}

export function pluralize(count: number, singular: string, plural = `${singular}s`): string {
  return `${count} ${count === 1 ? singular : plural}`;
}
