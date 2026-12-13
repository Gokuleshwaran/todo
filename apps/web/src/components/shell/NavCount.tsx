'use client';

import { useLocalToday } from '@/hooks/useLocalToday';
import { useTaskCounts } from '@/hooks/useTasks';

/** The open-task number next to a sidebar link; hidden while unknown or zero. */
export function NavCount({ kind }: { kind: 'inbox' | 'today' }) {
  const today = useLocalToday();
  const counts = useTaskCounts(today);
  const value = counts.data?.[kind];
  if (!value) return null;

  return (
    <span className="text-xs opacity-60">
      {value}
      <span className="sr-only"> open tasks</span>
    </span>
  );
}
