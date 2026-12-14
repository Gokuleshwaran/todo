import type { Stats } from '@todo/shared';
import { formatDuration } from '@/lib/duration';
import { formatRate, pluralize } from '@/lib/stats';
import { StatTile } from './StatTile';

interface PeriodTilesProps {
  stats: Stats;
}

/** The numbers of the selected range. */
export function PeriodTiles({ stats }: PeriodTilesProps) {
  const { summary } = stats;
  const rate = summary.completion_rate;

  return (
    <dl className="grid gap-3 sm:grid-cols-3">
      <StatTile label="Completed" value={String(summary.completed_in_range)} />
      <StatTile
        label="Completion rate"
        value={formatRate(rate.rate)}
        detail={
          rate.total === 0
            ? 'no tasks were due'
            : `${rate.done} of ${pluralize(rate.total, 'task')} due`
        }
      />
      <StatTile label="Time tracked" value={formatDuration(summary.tracked_seconds)} />
    </dl>
  );
}
