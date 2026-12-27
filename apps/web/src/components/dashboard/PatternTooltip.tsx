import { pluralize } from '@/lib/stats';

interface PatternTooltipProps {
  active?: boolean;
  payload?: readonly { payload?: { label?: string; count?: number } }[];
}

/** What a hovered bar stands for: the weekday or hour, and how many tasks were completed then. */
export function PatternTooltip({ active, payload }: PatternTooltipProps) {
  const point = payload?.[0]?.payload;
  if (!active || !point) return null;

  return (
    <div className="rounded-md border border-foreground/15 bg-background px-3 py-2 text-xs shadow-md">
      <p className="font-medium">{point.label}</p>
      <p className="opacity-80">{pluralize(point.count ?? 0, 'task')} completed</p>
    </div>
  );
}
