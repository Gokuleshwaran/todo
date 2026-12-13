import type { SupabaseClient } from '@supabase/supabase-js';
import {
  timeEntrySchema,
  type ListTimeEntriesQuery,
  type RunningEntry,
  type StartTimerData,
  type TimeEntry,
} from '@todo/shared';
import { toHttpError } from '../lib/dbError';
import { HttpError } from '../lib/httpError';

const TABLE = 'time_entries';

function parseEntry(row: unknown): TimeEntry {
  return timeEntrySchema.parse(row);
}

/** The caller's running entry, if any. The database allows at most one. */
async function findRunning(db: SupabaseClient): Promise<TimeEntry | null> {
  const { data, error } = await db.from(TABLE).select('*').is('ended_at', null).maybeSingle();
  if (error) throw toHttpError(error);
  return data ? parseEntry(data) : null;
}

async function taskTitle(db: SupabaseClient, taskId: string): Promise<string | null> {
  const { data, error } = await db.from('tasks').select('id, title').eq('id', taskId).maybeSingle();
  if (error) throw toHttpError(error);
  return data ? String((data as { title: unknown }).title) : null;
}

export async function getRunning(db: SupabaseClient): Promise<RunningEntry | null> {
  const running = await findRunning(db);
  if (!running) return null;
  return { ...running, task_title: (await taskTitle(db, running.task_id)) ?? '' };
}

/** Whole seconds between the start of an entry and `now`; never negative. */
export function elapsedSeconds(startedAt: string, now: Date): number {
  return Math.max(0, Math.round((now.getTime() - Date.parse(startedAt)) / 1000));
}

async function finish(db: SupabaseClient, entry: TimeEntry, now: Date): Promise<TimeEntry> {
  const elapsed = elapsedSeconds(entry.started_at, now);
  // A focus session ends at its planned length, even when the stop arrives
  // later (the tab was closed or asleep when the countdown ran out).
  const seconds = entry.planned_seconds ? Math.min(elapsed, entry.planned_seconds) : elapsed;
  const { data, error } = await db
    .from(TABLE)
    .update({
      ended_at: new Date(Date.parse(entry.started_at) + seconds * 1000).toISOString(),
      duration_seconds: seconds,
    })
    .eq('id', entry.id)
    .select('*')
    .single();
  if (error) throw toHttpError(error);
  return parseEntry(data);
}

/** Stops the running timer and saves its time. Returns null when nothing was running. */
export async function stopTimer(
  db: SupabaseClient,
  now: Date = new Date(),
): Promise<TimeEntry | null> {
  const running = await findRunning(db);
  return running ? finish(db, running, now) : null;
}

/** Stops the running timer only if it belongs to this task (used when the task is completed). */
export async function stopTimerOfTask(
  db: SupabaseClient,
  taskId: string,
  now: Date = new Date(),
): Promise<void> {
  const running = await findRunning(db);
  if (running && running.task_id === taskId) await finish(db, running, now);
}

/** Starts a timer on a task. A timer that is already running is stopped first. */
export async function startTimer(
  db: SupabaseClient,
  input: StartTimerData,
  now: Date = new Date(),
): Promise<RunningEntry> {
  // Another user's task is invisible under Row Level Security, so it is a 404 too.
  const title = await taskTitle(db, input.task_id);
  if (title === null) throw new HttpError(404, 'task_not_found', 'Task not found');

  await stopTimer(db, now);

  const { data, error } = await db
    .from(TABLE)
    .insert({
      task_id: input.task_id,
      started_at: now.toISOString(),
      entry_date: input.today,
      kind: input.kind,
      planned_seconds: input.planned_seconds ?? null,
    })
    .select('*')
    .single();
  if (error) throw toHttpError(error);
  return { ...parseEntry(data), task_title: title };
}

/** Time entries of a task, of a day, or both; newest first. */
export async function listTimeEntries(
  db: SupabaseClient,
  query: ListTimeEntriesQuery,
): Promise<TimeEntry[]> {
  let request = db.from(TABLE).select('*');
  if (query.task_id) request = request.eq('task_id', query.task_id);
  if (query.date) request = request.eq('entry_date', query.date);

  const { data, error } = await request
    .order('entry_date', { ascending: false })
    .order('started_at', { ascending: false });
  if (error) throw toHttpError(error);
  return (data ?? []).map(parseEntry);
}

/** Seconds tracked per task id, over finished entries. */
export async function trackedSecondsByTask(
  db: SupabaseClient,
  taskIds: string[],
): Promise<Map<string, number>> {
  const byTask = new Map<string, number>();
  if (taskIds.length === 0) return byTask;

  const { data, error } = await db
    .from(TABLE)
    .select('task_id, duration_seconds')
    .in('task_id', taskIds);
  if (error) throw toHttpError(error);

  for (const entry of (data ?? []) as { task_id: string; duration_seconds: number | null }[]) {
    byTask.set(entry.task_id, (byTask.get(entry.task_id) ?? 0) + (entry.duration_seconds ?? 0));
  }
  return byTask;
}
