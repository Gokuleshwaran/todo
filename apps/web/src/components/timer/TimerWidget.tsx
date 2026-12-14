'use client';

import { useStoredValue } from '@/hooks/useStoredValue';
import { useRunningTimer } from '@/hooks/useTimer';
import { BREAK_ENDS_KEY } from '@/lib/pomodoro';
import { BreakTimer } from './BreakTimer';
import { RunningTimer } from './RunningTimer';

/** Top-bar widget: the running timer or focus session, or the break that follows a session. */
export function TimerWidget() {
  const running = useRunningTimer();
  const [breakEnds] = useStoredValue(BREAK_ENDS_KEY, '');

  if (running.data) return <RunningTimer key={running.data.id} entry={running.data} />;

  const endsAt = Number(breakEnds);
  if (breakEnds && Number.isFinite(endsAt)) return <BreakTimer key={endsAt} endsAt={endsAt} />;
  return null;
}
