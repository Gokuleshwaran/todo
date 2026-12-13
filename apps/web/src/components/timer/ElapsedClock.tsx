'use client';

import { useNow } from '@/hooks/useNow';
import { formatClock } from '@/lib/duration';

/** Time since `startedAt`, ticking every second. */
export function ElapsedClock({ startedAt }: { startedAt: string }) {
  const now = useNow();
  if (now === 0) return null;

  const seconds = (now - Date.parse(startedAt)) / 1000;
  return (
    <span className="tabular-nums" role="timer">
      {formatClock(seconds)}
    </span>
  );
}
