'use client';

import { useEffect } from 'react';
import { useLocalToday } from '@/hooks/useLocalToday';
import { useTaskCounts } from '@/hooks/useTasks';
import { titleWithOverdue } from '@/lib/dates';

/**
 * Puts the number of overdue tasks in the browser tab title, for example
 * "(3) Today". It renders nothing. Pages set their own title when they
 * open, so the title is watched and the count is put back each time.
 */
export function OverdueTitle() {
  const today = useLocalToday();
  const counts = useTaskCounts(today);
  const overdue = counts.data?.overdue ?? 0;

  useEffect(() => {
    const apply = () => {
      const next = titleWithOverdue(document.title, overdue);
      // Only write when it differs, or the observer below would loop.
      if (document.title !== next) document.title = next;
    };
    apply();

    const observer = new MutationObserver(apply);
    observer.observe(document.head, { childList: true, subtree: true, characterData: true });
    return () => {
      observer.disconnect();
      document.title = titleWithOverdue(document.title, 0);
    };
  }, [overdue]);

  return null;
}
