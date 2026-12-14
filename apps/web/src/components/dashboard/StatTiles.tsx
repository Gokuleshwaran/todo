import type { Stats } from '@todo/shared';
import { formatDuration } from '@/lib/duration';
import { completedInPeriod, formatRate, pluralize } from '@/lib/stats';
import { StatTile } from './StatTile';

/** The headline numbers: streaks, completion rate, completed tasks and tracked time. */
export function StatTiles({ stats }: { stats: Stats }) {
  const { streak, completion_rate: rate } = stats;
  const period = `last ${stats.days} days`;

  return (
    <dl className="grid grid-cols-2 gap-3 lg:grid-cols-5">
      <StatTile
        label="Current streak"
        value={pluralize(streak.current, 'day')}
        detail="in a row with a completed task"
      />
      <StatTile
        label="Longest streak"
        value={pluralize(streak.longest, 'day')}
        detail="in the last year"
      />
      <StatTile
        label="Completion rate"
        value={formatRate(rate.rate)}
        detail={
          rate.total === 0
            ? `no tasks due, ${period}`
            : `${rate.done} of ${pluralize(rate.total, 'task')} due, ${period}`
        }
      />
      <StatTile label="Completed" value={String(completedInPeriod(stats))} detail={period} />
      <StatTile label="Time tracked" value={formatDuration(stats.total_seconds)} detail={period} />
    </dl>
  );
}
