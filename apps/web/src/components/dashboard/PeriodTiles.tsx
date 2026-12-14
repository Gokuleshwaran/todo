import type { Stats } from '@todo/shared';
import { formatDuration } from '@/lib/duration';
import { describeDelta, formatRate, pluralize, previousPeriodLabel, rateDelta } from '@/lib/stats';
import { DeltaBadge } from './DeltaBadge';
import { StatTile } from './StatTile';

interface PeriodTilesProps {
  stats: Stats;
}

const MINUTE = 60;
const minutes = (seconds: number) => Math.round(seconds / MINUTE);

/** The numbers of the selected range, each with its change against the range just before it. */
export function PeriodTiles({ stats }: PeriodTilesProps) {
  const { summary, focus, previous } = stats;
  const rate = summary.completion_rate;
  const against = previousPeriodLabel(previous.from, previous.to);
  const rateChange = rateDelta(rate.rate, previous.completion_rate.rate);

  return (
    <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <StatTile
        label="Completed"
        value={String(summary.completed_in_range)}
        detail={summary.completed_in_range === 1 ? 'task' : 'tasks'}
        footer={
          <DeltaBadge
            delta={describeDelta(summary.completed_in_range, previous.completed)}
            against={against}
          />
        }
      />
      <StatTile
        label="Completion rate"
        value={formatRate(rate.rate)}
        detail={
          rate.total === 0
            ? 'no tasks were due'
            : `${rate.done} of ${pluralize(rate.total, 'task')} due`
        }
        footer={
          rateChange ? (
            <DeltaBadge delta={rateChange} against={against} />
          ) : (
            `Nothing to compare with in the ${against}`
          )
        }
      />
      <StatTile
        label="Time tracked"
        value={formatDuration(summary.tracked_seconds)}
        detail="on all tasks"
        footer={
          <DeltaBadge
            delta={describeDelta(
              minutes(summary.tracked_seconds),
              minutes(previous.tracked_seconds),
              (value) => formatDuration(value * MINUTE),
            )}
            against={against}
          />
        }
      />
      <StatTile
        label="Focus sessions"
        value={String(focus.sessions)}
        detail={`${formatDuration(focus.seconds)} in Pomodoro`}
        footer={
          <DeltaBadge
            delta={describeDelta(focus.sessions, previous.focus_sessions)}
            against={against}
          />
        }
      />
    </dl>
  );
}
