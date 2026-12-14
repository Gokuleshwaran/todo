import type { Stats } from '@todo/shared';
import { formatDuration } from '@/lib/duration';
import { formatRate, pluralize } from '@/lib/stats';
import { StatTile } from './StatTile';

interface StatTilesProps {
  stats: Stats;
  /** The selected range inside a sentence, such as "the last 7 days". */
  period: string;
}

/** The headline numbers of the dashboard. Open, overdue, today and the streak do not depend on the range. */
export function StatTiles({ stats, period }: StatTilesProps) {
  const { summary } = stats;
  const rate = summary.completion_rate;

  return (
    <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <StatTile label="Completed today" value={String(summary.completed_today)} />
      <StatTile label="Completed" value={String(summary.completed_in_range)} detail={period} />
      <StatTile
        label="Current streak"
        value={pluralize(summary.streak_days, 'day')}
        detail={`longest in the last year: ${pluralize(summary.longest_streak, 'day')}`}
      />
      <StatTile
        label="Completion rate"
        value={formatRate(rate.rate)}
        detail={
          rate.total === 0
            ? `no tasks due in ${period}`
            : `${rate.done} of ${pluralize(rate.total, 'task')} due in ${period}`
        }
      />
      <StatTile
        label="Open tasks"
        value={String(summary.open)}
        detail="view all open tasks"
        href="/search?status=open"
      />
      <StatTile
        label="Overdue tasks"
        value={String(summary.overdue)}
        detail="view in Today"
        href="/today"
        tone={summary.overdue > 0 ? 'danger' : 'default'}
      />
      <StatTile
        label="Time tracked"
        value={formatDuration(summary.tracked_seconds)}
        detail={period}
      />
    </dl>
  );
}
