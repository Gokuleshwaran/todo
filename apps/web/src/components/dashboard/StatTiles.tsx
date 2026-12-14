import type { Stats } from '@todo/shared';
import { formatDuration } from '@/lib/duration';
import { formatRate, pluralize } from '@/lib/stats';
import { StatTile } from './StatTile';

interface StatTilesProps {
  stats: Stats;
  /** The selected range inside a sentence, such as "the last 7 days". */
  period: string;
}

/** The headline numbers of the dashboard. */
export function StatTiles({ stats, period }: StatTilesProps) {
  const { summary } = stats;
  const rate = summary.completion_rate;

  return (
    <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <StatTile label="Completed" value={String(summary.completed_in_range)} detail={period} />
      <StatTile
        label="Current streak"
        value={pluralize(summary.streak_days, 'day')}
        detail="in a row with a completed task"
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
        label="Time tracked"
        value={formatDuration(summary.tracked_seconds)}
        detail={period}
      />
    </dl>
  );
}
