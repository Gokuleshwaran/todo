'use client';

import { useEffect, useRef } from 'react';
import { useToast } from '@/components/ui/ToastProvider';
import { useNow } from '@/hooks/useNow';
import { setStoredValue } from '@/hooks/useStoredValue';
import { formatClock } from '@/lib/duration';
import { playChime, showNotification } from '@/lib/notify';
import { BREAK_ENDS_KEY } from '@/lib/pomodoro';

/** A break that ended longer ago than this ended while the app was closed: clear it quietly. */
const LATE_SECONDS = 60;

/** The break countdown after a focus session. `endsAt` is in milliseconds since 1970. */
export function BreakTimer({ endsAt }: { endsAt: number }) {
  const now = useNow();
  const toast = useToast();
  const finished = useRef<number | null>(null);

  const left = now === 0 ? null : (endsAt - now) / 1000;
  const over = left !== null && left <= 0;
  const late = left !== null && left < -LATE_SECONDS;

  useEffect(() => {
    if (!over || finished.current === endsAt) return;
    finished.current = endsAt;

    setStoredValue(BREAK_ENDS_KEY, '');
    if (late) return;
    playChime();
    const shown = showNotification('Break over', {
      body: 'Ready for the next focus session?',
      tag: `break-${endsAt}`,
    });
    if (!shown) toast({ message: 'Break over. Ready for the next focus session?' });
  }, [over, late, endsAt, toast]);

  if (left === null || over) return null;

  return (
    <div
      aria-label="Break"
      className="mr-auto flex items-center gap-2 rounded-md border border-foreground/20 px-3 py-1 text-sm"
    >
      <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full bg-green-500" />
      <span className="font-medium">Break</span>
      <span className="tabular-nums" role="timer">
        {formatClock(Math.ceil(left))}
      </span>
      <button
        type="button"
        onClick={() => setStoredValue(BREAK_ENDS_KEY, '')}
        className="rounded-md border border-foreground/20 px-2 py-0.5 text-xs hover:bg-foreground/5"
      >
        Skip
      </button>
    </div>
  );
}
