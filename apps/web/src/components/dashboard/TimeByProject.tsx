import type { Stats } from '@todo/shared';
import { formatDuration } from '@/lib/duration';

interface TimeByProjectProps {
  stats: Stats;
  /** The selected range inside a sentence, such as "the last 7 days". */
  period: string;
}

/** Tracked time per project as labelled bars, most time first. */
export function TimeByProject({ stats, period }: TimeByProjectProps) {
  const total = stats.summary.tracked_seconds;
  const items = stats.per_project.filter((item) => item.tracked_seconds > 0);
  const longest = Math.max(1, ...items.map((item) => item.tracked_seconds));

  return (
    <section aria-labelledby="dashboard-time-heading" className="flex min-w-0 flex-col gap-3">
      <h2 id="dashboard-time-heading" className="text-sm font-semibold">
        Time per project <span className="font-normal opacity-60">({formatDuration(total)})</span>
      </h2>
      {items.length === 0 ? (
        <p className="text-sm opacity-70">No time was tracked in {period}.</p>
      ) : (
        <ul className="flex flex-col gap-3 text-sm">
          {items.map((item) => (
            <li key={item.project_id ?? 'none'} className="flex flex-col gap-1">
              <div className="flex items-baseline justify-between gap-3">
                <span className="min-w-0 break-words">{item.name}</span>
                <span className="shrink-0 tabular-nums opacity-80">
                  {formatDuration(item.tracked_seconds)}
                </span>
              </div>
              <div aria-hidden="true" className="h-2 rounded-full bg-foreground/10">
                <div
                  className="h-2 rounded-full"
                  style={{
                    width: `${Math.max(1, (item.tracked_seconds / longest) * 100)}%`,
                    backgroundColor: item.color,
                  }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
