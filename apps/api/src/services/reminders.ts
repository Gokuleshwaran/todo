import type { SupabaseClient } from '@supabase/supabase-js';
import { reminderSchema, type Reminder } from '@todo/shared';
import { toHttpError } from '../lib/dbError';
import { HttpError } from '../lib/httpError';

/** Open tasks whose reminder time has come and that have not been shown yet. */
export async function dueReminders(db: SupabaseClient, now: string): Promise<Reminder[]> {
  const { data, error } = await db
    .from('tasks')
    .select('id, title, remind_at, due_date, due_time')
    .neq('status', 'done')
    .is('reminded_at', null)
    .lte('remind_at', new Date(now).toISOString())
    .order('remind_at', { ascending: true });
  if (error) throw toHttpError(error);

  return (data ?? []).map((row) => {
    const { id, title, remind_at, due_date, due_time } = row as Reminder;
    return reminderSchema.parse({ id, title, remind_at, due_date, due_time });
  });
}

/**
 * Marks a reminder as shown. Only the first caller gets `true`: the update
 * only matches while `reminded_at` is still empty, so several open tabs
 * cannot all show the same reminder.
 */
export async function acknowledgeReminder(
  db: SupabaseClient,
  taskId: string,
  now: Date = new Date(),
): Promise<boolean> {
  const found = await db.from('tasks').select('id').eq('id', taskId).maybeSingle();
  if (found.error) throw toHttpError(found.error);
  if (!found.data) throw new HttpError(404, 'task_not_found', 'Task not found');

  const { data, error } = await db
    .from('tasks')
    .update({ reminded_at: now.toISOString() })
    .eq('id', taskId)
    .is('reminded_at', null)
    .select('id');
  if (error) throw toHttpError(error);
  return (data ?? []).length > 0;
}
