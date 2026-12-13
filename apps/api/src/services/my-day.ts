import type { SupabaseClient } from '@supabase/supabase-js';
import type { MyDay } from '@todo/shared';
import { toHttpError } from '../lib/dbError';
import { withTags } from './tasks';

/** Seconds tracked on `date`, over all tasks. A timer that is still running does not count yet. */
export async function trackedSecondsOn(db: SupabaseClient, date: string): Promise<number> {
  const { data, error } = await db
    .from('time_entries')
    .select('duration_seconds')
    .eq('entry_date', date);
  if (error) throw toHttpError(error);

  return ((data ?? []) as { duration_seconds: number | null }[]).reduce(
    (total, entry) => total + (entry.duration_seconds ?? 0),
    0,
  );
}

/**
 * The tasks planned for `today`. A task belongs to the day in its
 * `my_day_date`, so the list starts empty each new day.
 */
export async function getMyDay(db: SupabaseClient, today: string): Promise<MyDay> {
  const planned = await db
    .from('tasks')
    .select('*')
    .is('parent_id', null)
    .eq('my_day_date', today)
    .order('position', { ascending: true })
    .order('created_at', { ascending: true });
  if (planned.error) throw toHttpError(planned.error);

  const [tasks, trackedSeconds] = await Promise.all([
    withTags(db, planned.data ?? []),
    trackedSecondsOn(db, today),
  ]);
  return { tasks, tracked_seconds: trackedSeconds };
}
