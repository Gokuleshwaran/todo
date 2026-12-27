import type { Stats } from '@todo/shared';
import { goalProgress, pluralize } from '@/lib/stats';
import { GoalRing } from './GoalRing';
import { StatTile } from './StatTile';

interface NowStripProps {
  summary: Stats['summary'];
  /** The daily goal, or null without one. */
  goal: number | null;
  /** Whether the goal is known yet. */
  goalStatus: 'loading' | 'error' | 'ready';
  onEditGoal: () => void;
  onRetryGoal: () => void;
}

const linkButtonClass = 'self-start text-xs underline underline-offset-2 hover:opacity-80';

/** How today is going: progress towards the goal, the streak, and what is overdue and open. */
export function NowStrip({ summary, goal, goalStatus, onEditGoal, onRetryGoal }: NowStripProps) {
  const progress = goalProgress(summary.completed_today, goal);

  return (
    <div className="grid gap-3 lg:grid-cols-5">
      <div className="flex items-center gap-4 rounded-lg border border-foreground/10 p-4 lg:col-span-2">
        <GoalRing done={summary.completed_today} goal={goal} />
        <div className="flex min-w-0 flex-col gap-1">
          <p className="text-xs font-medium opacity-70">Completed today</p>
          <p className="text-2xl font-semibold tracking-tight tabular-nums">
            {goal === null ? summary.completed_today : `${summary.completed_today} of ${goal}`}
          </p>
          {goal !== null && (
            <p className="text-xs opacity-70">
              {progress.met ? 'Goal reached' : `${progress.remaining} to go`}
            </p>
          )}
          {goalStatus === 'ready' && (
            <button type="button" onClick={onEditGoal} className={linkButtonClass}>
              {goal === null ? 'Set a daily goal' : 'Change goal'}
            </button>
          )}
          {goalStatus === 'error' && (
            <p className="text-xs opacity-70">
              Could not load your goal.{' '}
              <button type="button" onClick={onRetryGoal} className={linkButtonClass}>
                Retry
              </button>
            </p>
          )}
        </div>
      </div>
      <dl className="grid grid-cols-3 gap-3 lg:col-span-3">
        <StatTile
          label="Streak"
          value={String(summary.streak_days)}
          detail={`${summary.streak_days === 1 ? 'day' : 'days'} in a row · best ${pluralize(summary.longest_streak, 'day')}`}
        />
        <StatTile
          label="Overdue"
          value={String(summary.overdue)}
          detail="View in Today"
          href="/today"
          tone={summary.overdue > 0 ? 'danger' : 'default'}
        />
        <StatTile
          label="Open"
          value={String(summary.open)}
          detail="View open tasks"
          href="/search?status=open"
        />
      </dl>
    </div>
  );
}
