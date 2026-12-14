'use client';

import type { Task } from '@todo/shared';
import { useStartFocus } from '@/hooks/useFocus';

/** Starts a focus session on the task (the "Focus" action). */
export function FocusButton({ task }: { task: Pick<Task, 'id' | 'title'> }) {
  const focus = useStartFocus();

  return (
    <button
      type="button"
      disabled={!focus.ready}
      onClick={() => focus.start(task)}
      className="rounded-md border border-foreground/20 px-3 py-1.5 text-sm hover:bg-foreground/10"
    >
      Focus ({focus.workMinutes} min)
    </button>
  );
}
