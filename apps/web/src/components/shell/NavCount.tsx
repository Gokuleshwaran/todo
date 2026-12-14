'use client';

import { useLocalToday } from '@/hooks/useLocalToday';
import { useTaskCounts } from '@/hooks/useTasks';

/**
 * The open-task number next to a sidebar link; hidden while unknown or zero.
 * Today also gets a red badge with the number of overdue tasks.
 */
export function NavCount({ kind }: { kind: 'inbox' | 'today' }) {
  const today = useLocalToday();
  const counts = useTaskCounts(today);
  const value = counts.data?.[kind];
  // Overdue tasks are listed under Today, so their badge sits there.
  const overdue = kind === 'today' ? (counts.data?.overdue ?? 0) : 0;
  if (!value) return null;

  return (
    <span className="flex items-center gap-1.5">
      {overdue > 0 && (
        <span className="rounded-full bg-red-600 px-1.5 text-xs font-medium leading-5 text-white">
          {overdue}
          <span className="sr-only"> overdue</span>
        </span>
      )}
      <span className="text-xs opacity-60">
        {value}
        <span className="sr-only"> open tasks</span>
      </span>
    </span>
  );
}
