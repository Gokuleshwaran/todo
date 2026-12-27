import { goalProgress, pluralize } from '@/lib/stats';

interface GoalRingProps {
  /** Tasks completed today. */
  done: number;
  /** The daily goal; null draws an empty ring around the count. */
  goal: number | null;
}

const SIZE = 76;
const STROKE = 7;
const CENTER = SIZE / 2;
const RADIUS = (SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/** Today's completed tasks inside a ring that fills up towards the daily goal. */
export function GoalRing({ done, goal }: GoalRingProps) {
  const progress = goalProgress(done, goal);
  const label =
    goal === null
      ? `${pluralize(done, 'task')} completed today`
      : `${done} of ${pluralize(goal, 'task')} completed today`;

  return (
    <svg
      role="img"
      aria-label={label}
      width={SIZE}
      height={SIZE}
      viewBox={`0 0 ${SIZE} ${SIZE}`}
      className="shrink-0"
    >
      <circle
        cx={CENTER}
        cy={CENTER}
        r={RADIUS}
        fill="none"
        stroke="var(--chart-grid)"
        strokeWidth={STROKE}
      />
      {progress.ratio > 0 && (
        <circle
          cx={CENTER}
          cy={CENTER}
          r={RADIUS}
          fill="none"
          stroke={progress.met ? 'var(--chart-1-strong)' : 'var(--chart-1)'}
          strokeWidth={STROKE}
          strokeLinecap="round"
          strokeDasharray={`${CIRCUMFERENCE * progress.ratio} ${CIRCUMFERENCE}`}
          transform={`rotate(-90 ${CENTER} ${CENTER})`}
        />
      )}
      <text
        x={CENTER}
        y={CENTER}
        textAnchor="middle"
        dominantBaseline="central"
        fill="currentColor"
        className="text-xl font-semibold tabular-nums"
      >
        {done}
      </text>
    </svg>
  );
}
