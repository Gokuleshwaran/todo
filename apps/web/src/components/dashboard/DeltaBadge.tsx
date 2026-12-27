import type { Delta } from '@/lib/stats';

interface DeltaBadgeProps {
  delta: Delta;
  /** What the change is measured against, such as "previous 7 days". */
  against: string;
}

const ARROWS: Record<Delta['direction'], string> = { up: '↑', down: '↓', same: '→' };

/** The change against the previous period, as a signed number with an arrow: never colour alone. */
export function DeltaBadge({ delta, against }: DeltaBadgeProps) {
  return (
    <span className="inline-flex flex-wrap items-baseline gap-x-1">
      <span aria-hidden="true">{ARROWS[delta.direction]}</span>
      <span className="font-medium tabular-nums">{delta.text}</span>
      <span>vs {against}</span>
    </span>
  );
}
