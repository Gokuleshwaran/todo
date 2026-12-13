import type { SupabaseClient } from '@supabase/supabase-js';
import type { Review, ReviewNote } from '@todo/shared';
import { toHttpError } from '../lib/dbError';
import { withTags } from './tasks';

const TABLE = 'daily_reviews';

interface ReviewRow {
  id: string;
  note: string | null;
  updated_at: string;
}

async function findNote(db: SupabaseClient, date: string): Promise<ReviewRow | null> {
  const { data, error } = await db
    .from(TABLE)
    .select('id, note, updated_at')
    .eq('review_date', date)
    .maybeSingle();
  if (error) throw toHttpError(error);
  return (data as ReviewRow | null) ?? null;
}

/** Time tracked on `date` per task, most time first. */
async function timeByTask(db: SupabaseClient, date: string): Promise<Review['time_by_task']> {
  const entries = await db
    .from('time_entries')
    .select('task_id, duration_seconds')
    .eq('entry_date', date);
  if (entries.error) throw toHttpError(entries.error);

  const seconds = new Map<string, number>();
  for (const entry of (entries.data ?? []) as {
    task_id: string;
    duration_seconds: number | null;
  }[]) {
    seconds.set(entry.task_id, (seconds.get(entry.task_id) ?? 0) + (entry.duration_seconds ?? 0));
  }
  const taskIds = [...seconds.keys()];
  if (taskIds.length === 0) return [];

  const tasks = await db.from('tasks').select('id, title').in('id', taskIds);
  if (tasks.error) throw toHttpError(tasks.error);
  const titles = new Map(
    ((tasks.data ?? []) as { id: string; title: string }[]).map((task) => [task.id, task.title]),
  );

  return taskIds
    .map((taskId) => ({
      task_id: taskId,
      title: titles.get(taskId) ?? '',
      seconds: seconds.get(taskId) ?? 0,
    }))
    .filter((item) => item.seconds > 0)
    .sort((a, b) => b.seconds - a.seconds || a.title.localeCompare(b.title));
}

/** What happened on one day: the note, what got done, what was planned but not finished, and the time. */
export async function getReview(db: SupabaseClient, date: string): Promise<Review> {
  const topLevel = () => db.from('tasks').select('*').is('parent_id', null);
  const [note, completed, unfinished, time] = await Promise.all([
    findNote(db, date),
    topLevel()
      .eq('status', 'done')
      .eq('completed_on', date)
      .order('completed_at', { ascending: true }),
    topLevel()
      .neq('status', 'done')
      .eq('my_day_date', date)
      .order('position', { ascending: true })
      .order('created_at', { ascending: true }),
    timeByTask(db, date),
  ]);
  if (completed.error) throw toHttpError(completed.error);
  if (unfinished.error) throw toHttpError(unfinished.error);

  const [completedTasks, unfinishedTasks] = await Promise.all([
    withTags(db, completed.data ?? []),
    withTags(db, unfinished.data ?? []),
  ]);

  return {
    review_date: date,
    note: note?.note ?? null,
    updated_at: note?.updated_at ?? null,
    completed_tasks: completedTasks,
    unfinished_my_day_tasks: unfinishedTasks,
    total_seconds: time.reduce((total, item) => total + item.seconds, 0),
    time_by_task: time,
  };
}

/** Saves the note of a day: one row per user and day, created on the first save. */
export async function saveReviewNote(
  db: SupabaseClient,
  date: string,
  note: string,
): Promise<ReviewNote> {
  const existing = await findNote(db, date);
  const value = note.trim() === '' ? null : note;

  const { data, error } = existing
    ? await db
        .from(TABLE)
        .update({ note: value })
        .eq('id', existing.id)
        .select('note, updated_at')
        .single()
    : await db
        .from(TABLE)
        .insert({ review_date: date, note: value })
        .select('note, updated_at')
        .single();
  if (error) throw toHttpError(error);

  const saved = data as Pick<ReviewRow, 'note' | 'updated_at'>;
  return { review_date: date, note: saved.note, updated_at: saved.updated_at };
}
