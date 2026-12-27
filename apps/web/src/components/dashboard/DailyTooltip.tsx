import { formatDuration } from '@/lib/duration';
import { pluralize } from '@/lib/stats';

interface DailyTooltipProps {
  active?: boolean;
  payload?: readonly { payload?: { label?: string; completed?: number; seconds?: number } }[];
}

/** What a hovered day stands for: its date, the tasks completed and the time tracked. */
export function DailyTooltip({ active, payload }: DailyTooltipProps) {
  const point = payload?.[0]?.payload;
  if (!active || !point) return null;

  return (
    <div className="rounded-md border border-foreground/15 bg-background px-3 py-2 text-xs shadow-md">
      <p className="font-medium">{point.label}</p>
      <p className="opacity-80">{pluralize(point.completed ?? 0, 'task')} completed</p>
      <p className="opacity-80">{formatDuration(point.seconds ?? 0)} tracked</p>
    </div>
  );
}
