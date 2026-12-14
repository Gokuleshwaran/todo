import type { SupabaseClient } from '@supabase/supabase-js';
import { STATS_STREAK_DAYS, STATS_WEEKS, type Stats, type StatsPeriod } from '@todo/shared';
import { addDays, format, parseISO, startOfWeek, subDays } from 'date-fns';
import { toHttpError } from '../lib/dbError';

const ISO_DATE = 'yyyy-MM-dd';
/** Supabase returns at most this many rows per request, so longer results are read in pages. */
const PAGE_SIZE = 1000;
/** Ids per `in` filter, to keep the request URL short. */
const IN_CHUNK = 100;
const INBOX = { name: 'Inbox', color: '#64748b' };

const shift = (date: string, days: number): string =>
  format(addDays(parseISO(date), days), ISO_DATE);
/** The Monday of the week `date` is in. */
const weekStart = (date: string): string =>
  format(startOfWeek(parseISO(date), { weekStartsOn: 1 }), ISO_DATE);

interface PageResult {
  data: unknown[] | null;
  error: { code?: string; message: string } | null;
}

/** Reads every row of a query, page by page. `page` must apply a stable order. */
async function fetchAll<T>(page: (from: number, to: number) => PromiseLike<PageResult>) {
  const rows: T[] = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await page(from, from + PAGE_SIZE - 1);
    if (error) throw toHttpError(error);
    rows.push(...((data ?? []) as T[]));
    if ((data ?? []).length < PAGE_SIZE) return rows;
  }
}

/** Rows of `table` whose id is in `ids`. */
async function fetchByIds<T>(
  db: SupabaseClient,
  table: string,
  columns: string,
  ids: string[],
): Promise<T[]> {
  const chunks: string[][] = [];
  for (let start = 0; start < ids.length; start += IN_CHUNK) {
    chunks.push(ids.slice(start, start + IN_CHUNK));
  }
  const results = await Promise.all(
    chunks.map((chunk) => db.from(table).select(columns).in('id', chunk)),
  );
  return results.flatMap((result) => {
    if (result.error) throw toHttpError(result.error);
    return (result.data ?? []) as T[];
  });
}

/** One entry per day from `from` to `to`, with the number of completions on it. */
export function completedPerDay(
  counts: ReadonlyMap<string, number>,
  from: string,
  to: string,
): Stats['completed_per_day'] {
  const days: Stats['completed_per_day'] = [];
  for (let date = from; date <= to; date = shift(date, 1)) {
    days.push({ date, count: counts.get(date) ?? 0 });
  }
  return days;
}

/** The last `STATS_WEEKS` weeks up to the week of `today`, oldest first. */
export function completedPerWeek(
  counts: ReadonlyMap<string, number>,
  today: string,
): Stats['completed_per_week'] {
  const current = weekStart(today);
  const totals = new Map<string, number>();
  for (const [date, count] of counts) {
    if (date > today) continue;
    const week = weekStart(date);
    totals.set(week, (totals.get(week) ?? 0) + count);
  }
  const weeks: Stats['completed_per_week'] = [];
  for (let index = STATS_WEEKS - 1; index >= 0; index -= 1) {
    const week = shift(current, -7 * index);
    weeks.push({ week_start: week, count: totals.get(week) ?? 0 });
  }
  return weeks;
}

/** Runs of consecutive days with a completion, among the days from `from` to `today`. */
export function streaks(
  counts: ReadonlyMap<string, number>,
  from: string,
  today: string,
): Stats['streak'] {
  const active = (date: string) => (counts.get(date) ?? 0) > 0;

  let longest = 0;
  let run = 0;
  for (let date = from; date <= today; date = shift(date, 1)) {
    run = active(date) ? run + 1 : 0;
    longest = Math.max(longest, run);
  }

  // A day that has only just started does not break the streak.
  let current = 0;
  for (let date = active(today) ? today : shift(today, -1); date >= from; date = shift(date, -1)) {
    if (!active(date)) break;
    current += 1;
  }

  return { current, longest };
}

/** Time tracked from `from` to `to`, per project of the task it was tracked on. */
async function timeByProject(
  db: SupabaseClient,
  from: string,
  to: string,
): Promise<Stats['time_by_project']> {
  const entries = await fetchAll<{ task_id: string; duration_seconds: number | null }>(
    (first, last) =>
      db
        .from('time_entries')
        .select('id, task_id, duration_seconds')
        .gte('entry_date', from)
        .lte('entry_date', to)
        .order('id', { ascending: true })
        .range(first, last),
  );

  const byTask = new Map<string, number>();
  for (const entry of entries) {
    byTask.set(entry.task_id, (byTask.get(entry.task_id) ?? 0) + (entry.duration_seconds ?? 0));
  }
  if (byTask.size === 0) return [];

  type TaskRow = { id: string; project_id: string | null; parent_id: string | null };
  const columns = 'id, project_id, parent_id';
  const tasks = await fetchByIds<TaskRow>(db, 'tasks', columns, [...byTask.keys()]);
  const known = new Map(tasks.map((task) => [task.id, task]));
  // A subtask has no project of its own; its time counts for its parent's project.
  const missingParents = [
    ...new Set(
      tasks.flatMap((task) =>
        task.parent_id && !known.has(task.parent_id) ? [task.parent_id] : [],
      ),
    ),
  ];
  for (const parent of await fetchByIds<TaskRow>(db, 'tasks', columns, missingParents)) {
    known.set(parent.id, parent);
  }

  const byProject = new Map<string | null, number>();
  for (const [taskId, seconds] of byTask) {
    const task = known.get(taskId);
    const owner = task?.parent_id ? known.get(task.parent_id) : task;
    const projectId = owner?.project_id ?? null;
    byProject.set(projectId, (byProject.get(projectId) ?? 0) + seconds);
  }

  const projectIds = [...byProject.keys()].filter((id): id is string => id !== null);
  const projects = new Map(
    (
      await fetchByIds<{ id: string; name: string; color: string }>(
        db,
        'projects',
        'id, name, color',
        projectIds,
      )
    ).map((project) => [project.id, project]),
  );

  return [...byProject]
    .map(([projectId, seconds]) => {
      const project = projectId ? projects.get(projectId) : undefined;
      return {
        project_id: project ? project.id : null,
        name: project?.name ?? INBOX.name,
        color: project?.color ?? INBOX.color,
        seconds,
      };
    })
    .filter((item) => item.seconds > 0)
    .sort((a, b) => b.seconds - a.seconds || a.name.localeCompare(b.name));
}

/** The dashboard numbers for the `days` days ending on `today` (the user's local date). */
export async function getStats(
  db: SupabaseClient,
  today: string,
  days: StatsPeriod,
): Promise<Stats> {
  const from = format(subDays(parseISO(today), days - 1), ISO_DATE);
  // Streaks look further back than any period or the weekly series.
  const historyFrom = shift(today, -(STATS_STREAK_DAYS - 1));

  const [completed, due, time] = await Promise.all([
    fetchAll<{ completed_on: string }>((first, last) =>
      db
        .from('tasks')
        .select('id, completed_on')
        .is('parent_id', null)
        .eq('status', 'done')
        .gte('completed_on', historyFrom)
        .lte('completed_on', today)
        .order('id', { ascending: true })
        .range(first, last),
    ),
    fetchAll<{ status: string }>((first, last) =>
      db
        .from('tasks')
        .select('id, status')
        .is('parent_id', null)
        .gte('due_date', from)
        .lte('due_date', today)
        .order('id', { ascending: true })
        .range(first, last),
    ),
    timeByProject(db, from, today),
  ]);

  const counts = new Map<string, number>();
  for (const task of completed) {
    counts.set(task.completed_on, (counts.get(task.completed_on) ?? 0) + 1);
  }

  const done = due.filter((task) => task.status === 'done').length;

  return {
    from,
    to: today,
    days,
    completed_per_day: completedPerDay(counts, from, today),
    completed_per_week: completedPerWeek(counts, today),
    streak: streaks(counts, historyFrom, today),
    completion_rate: { done, total: due.length, rate: due.length > 0 ? done / due.length : null },
    total_seconds: time.reduce((total, item) => total + item.seconds, 0),
    time_by_project: time,
  };
}
