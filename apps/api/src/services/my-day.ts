import type { SupabaseClient } from '@supabase/supabase-js';
import type { MyDay, MyDaySuggestion, MyDaySuggestionReason, Task } from '@todo/shared';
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

  const [tasks, suggestions, trackedSeconds] = await Promise.all([
    withTags(db, planned.data ?? []),
    suggestionsFor(db, today),
    trackedSecondsOn(db, today),
  ]);
  return { tasks, suggestions, tracked_seconds: trackedSeconds };
}

const REASON_ORDER: MyDaySuggestionReason[] = ['carried_over', 'overdue', 'due_today'];

/**
 * Why an open task that is not in today's plan is worth suggesting, or null
 * when it is not. A task left over from an earlier My Day is "carried over"
 * even when it is also overdue: that is the more useful thing to say.
 */
export function suggestionReason(
  task: Pick<Task, 'status' | 'my_day_date' | 'due_date'>,
  today: string,
): MyDaySuggestionReason | null {
  if (task.status === 'done' || task.my_day_date === today) return null;
  // ISO dates compare correctly as strings.
  if (task.my_day_date && task.my_day_date < today) return 'carried_over';
  if (task.due_date && task.due_date < today) return 'overdue';
  if (task.due_date === today) return 'due_today';
  return null;
}

async function suggestionsFor(db: SupabaseClient, today: string): Promise<MyDaySuggestion[]> {
  const open = () => db.from('tasks').select('*').is('parent_id', null).neq('status', 'done');
  const [carried, due] = await Promise.all([
    open().lt('my_day_date', today),
    open().lte('due_date', today),
  ]);
  if (carried.error) throw toHttpError(carried.error);
  if (due.error) throw toHttpError(due.error);

  // A task can match both queries; keep it once.
  const rows = new Map<string, unknown>();
  for (const row of [...(carried.data ?? []), ...(due.data ?? [])] as { id: string }[]) {
    rows.set(row.id, row);
  }

  const suggestions: MyDaySuggestion[] = [];
  for (const task of await withTags(db, [...rows.values()])) {
    const reason = suggestionReason(task, today);
    if (reason) suggestions.push({ task, reason });
  }

  return suggestions.sort(
    (a, b) =>
      REASON_ORDER.indexOf(a.reason) - REASON_ORDER.indexOf(b.reason) ||
      (a.task.due_date ?? '9999').localeCompare(b.task.due_date ?? '9999') ||
      a.task.priority - b.task.priority ||
      a.task.created_at.localeCompare(b.task.created_at),
  );
}
