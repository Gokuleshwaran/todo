'use client';

import { useEffect, useSyncExternalStore } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { pingApi } from '@/lib/api';
import { isApiReachable, setApiReachable, subscribeApiReachable } from '@/lib/connection';

const CHECK_EVERY_MS = 5000;

/** Says so while the API cannot be reached, and goes away once it answers again. */
export function ConnectionBanner() {
  const reachable = useSyncExternalStore(subscribeApiReachable, isApiReachable, () => true);
  const queryClient = useQueryClient();

  useEffect(() => {
    if (reachable) return;

    let cancelled = false;
    const check = async () => {
      if (!(await pingApi()) || cancelled) return;
      setApiReachable(true);
      // Load again whatever failed while the connection was down.
      void queryClient.invalidateQueries();
    };
    const timer = window.setInterval(() => void check(), CHECK_EVERY_MS);
    window.addEventListener('online', check);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
      window.removeEventListener('online', check);
    };
  }, [reachable, queryClient]);

  if (reachable) return null;

  return (
    <div
      role="alert"
      className="border-b border-danger/40 bg-danger/10 px-4 py-2 text-center text-sm"
    >
      Cannot reach the server. Your changes are not being saved. Trying again…
    </div>
  );
}
