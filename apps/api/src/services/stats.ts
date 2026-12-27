import type { SupabaseClient } from '@supabase/supabase-js';
import {
  isCompletedPomodoro,
  STATS_HEATMAP_DAYS,
  STATS_NO_PROJECT,
  STATS_PATTERN_DAYS,
  STATS_STREAK_DAYS,
  type Stats,
  type StatsQuery,
  type TimeEntryKind,
} from '@todo/shared';
import { addDays, differenceInCalendarDays, format, getDay, parseISO } from 'date-fns';
import { toHttpError } from '../lib/dbError';

const ISO_DATE = 'yyyy-MM-dd';
/** Supabase returns at most this many rows per request, so longer results are read in pages. */
const PAGE_SIZE = 1000;
/** Ids per `in` filter, to keep the request URL short. */
const IN_CHUNK = 100;
const NO_PROJECT_COLOR = '#64748b';

const shift = (date: string, days: number): string =>
  format(addDays(parseISO(date), days), ISO_DATE);
const earlier = (a: string, b: string): string => (a < b ? a : b);
const add = <K>(totals: Map<K, number>, key: K, amount: number) =>
  totals.set(key, (totals.get(key) ?? 0) + amount);
/** The total of the days from `from` to `to` in a per-day map. */
const sumDays = (totals: ReadonlyMap<string, number>, from: string, to: string): number => {
  let sum = 0;
  for (const [date, amount] of totals) {
    if (date >= from && date <= to) sum += amount;
  }
  return sum;
};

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

/** One row per day from `from` to `to`, with what was completed and tracked on it. */
export function perDay(
  completed: ReadonlyMap<string, number>,
  tracked: ReadonlyMap<string, number>,
  from: string,
  to: string,
): Stats['per_day'] {
  const days: Stats['per_day'] = [];
  for (let date = from; date <= to; date = shift(date, 1)) {
    days.push({
      date,
      completed: completed.get(date) ?? 0,
      tracked_seconds: tracked.get(date) ?? 0,
    });
  }
  return days;
}

/** Tasks completed on each of the `STATS_HEATMAP_DAYS` days ending `today`, oldest first. */
export function heatmap(completed: ReadonlyMap<string, number>, today: string): Stats['heatmap'] {
  const days: Stats['heatmap'] = [];
  for (let date = shift(today, -(STATS_HEATMAP_DAYS - 1)); date <= today; date = shift(date, 1)) {
    days.push({ date, completed: completed.get(date) ?? 0 });
  }
  return days;
}

/** The hour (0–23) an instant falls in, in a time zone. */
function hourIn(formatter: Intl.DateTimeFormat, instant: string): number | null {
  const time = Date.parse(instant);
  if (Number.isNaN(time)) return null;
  const hour = Number(formatter.formatToParts(time).find((part) => part.type === 'hour')?.value);
  return Number.isInteger(hour) ? hour % 24 : null;
}

/**
 * Completed tasks by weekday (Monday first) and by hour of day, over the
 * `STATS_PATTERN_DAYS` days ending `today`. The weekday is that of the local
 * day stored with the task; the hour is read from `completed_at` in `tz`.
 */
export function patterns(
  done: readonly { completed_on: string; completed_at: string | null }[],
  today: string,
  tz = 'UTC',
): Stats['patterns'] {
  const from = shift(today, -(STATS_PATTERN_DAYS - 1));
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: tz,
    hour: 'numeric',
    hourCycle: 'h23',
  });
  const byWeekday = Array.from({ length: 7 }, () => 0);
  const byHour = Array.from({ length: 24 }, () => 0);

  for (const task of done) {
    if (task.completed_on < from || task.completed_on > today) continue;
    // getDay counts from Sunday; the series starts on Monday.
    byWeekday[(getDay(parseISO(task.completed_on)) + 6) % 7]! += 1;
    const hour = task.completed_at ? hourIn(formatter, task.completed_at) : null;
    if (hour !== null) byHour[hour]! += 1;
  }

  return { from, to: today, by_weekday: byWeekday, by_hour: byHour };
}

/** Runs of consecutive days with a completion, among the days from `from` to `today`. */
export function streaks(
  completed: ReadonlyMap<string, number>,
  from: string,
  today: string,
): { current: number; longest: number } {
  const active = (date: string) => (completed.get(date) ?? 0) > 0;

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

interface TimeTotals {
  byDay: Map<string, number>;
  /** Completed Pomodoro sessions per day. */
  focusSessionsByDay: Map<string, number>;
  /** Time in Pomodoro sessions per day, sessions stopped early included. */
  focusSecondsByDay: Map<string, number>;
  byProject: Map<string | null, number>;
}

/**
 * Time tracked from `from` to `to`, per day, and from `projectsFrom` on also
 * per project of the task it was tracked on.
 */
async function trackedTime(
  db: SupabaseClient,
  from: string,
  to: string,
  projectsFrom: string,
): Promise<TimeTotals> {
  const entries = await fetchAll<{
    task_id: string;
    entry_date: string;
    duration_seconds: number | null;
    kind: TimeEntryKind;
    planned_seconds: number | null;
  }>((first, last) =>
    db
      .from('time_entries')
      .select('id, task_id, entry_date, duration_seconds, kind, planned_seconds')
      .gte('entry_date', from)
      .lte('entry_date', to)
      .order('id', { ascending: true })
      .range(first, last),
  );

  const byDay = new Map<string, number>();
  const focusSessionsByDay = new Map<string, number>();
  const focusSecondsByDay = new Map<string, number>();
  const byTask = new Map<string, number>();
  for (const entry of entries) {
    const seconds = entry.duration_seconds ?? 0;
    add(byDay, entry.entry_date, seconds);
    if (entry.kind === 'pomodoro') add(focusSecondsByDay, entry.entry_date, seconds);
    if (isCompletedPomodoro(entry)) add(focusSessionsByDay, entry.entry_date, 1);
    if (entry.entry_date >= projectsFrom) add(byTask, entry.task_id, seconds);
  }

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
    add(byProject, owner?.project_id ?? null, seconds);
  }

  return { byDay, focusSessionsByDay, focusSecondsByDay, byProject };
}

/** Completed tasks and tracked time per project, most time first; projects with neither are left out. */
async function perProject(
  db: SupabaseClient,
  completed: ReadonlyMap<string | null, number>,
  tracked: ReadonlyMap<string | null, number>,
): Promise<Stats['per_project']> {
  const keys = [...new Set([...completed.keys(), ...tracked.keys()])];
  const projects = new Map(
    (
      await fetchByIds<{ id: string; name: string; color: string }>(
        db,
        'projects',
        'id, name, color',
        keys.filter((id): id is string => id !== null),
      )
    ).map((project) => [project.id, project]),
  );

  // A project that can no longer be read counts as no project, like its tasks would.
  const rows = new Map<string | null, Stats['per_project'][number]>();
  for (const key of keys) {
    const project = key ? projects.get(key) : undefined;
    const id = project ? project.id : null;
    const row = rows.get(id) ?? {
      project_id: id,
      name: project?.name ?? STATS_NO_PROJECT,
      color: project?.color ?? NO_PROJECT_COLOR,
      completed: 0,
      tracked_seconds: 0,
    };
    row.completed += completed.get(key) ?? 0;
    row.tracked_seconds += tracked.get(key) ?? 0;
    rows.set(id, row);
  }

  return [...rows.values()]
    .filter((row) => row.completed > 0 || row.tracked_seconds > 0)
    .sort(
      (a, b) =>
        b.tracked_seconds - a.tracked_seconds ||
        b.completed - a.completed ||
        a.name.localeCompare(b.name),
    );
}

/** Of `tasks`, how many are done. */
function completionRate(
  tasks: readonly { status: string }[],
): Stats['previous']['completion_rate'] {
  const done = tasks.filter((task) => task.status === 'done').length;
  return { done, total: tasks.length, rate: tasks.length > 0 ? done / tasks.length : null };
}

/** The dashboard numbers for the range `from`–`to`, seen from the user's local `today`. */
export async function getStats(
  db: SupabaseClient,
  { from, to, today, tz }: StatsQuery,
): Promise<Stats> {
  // The range of the same length that ends the day before `from`.
  const length = differenceInCalendarDays(parseISO(to), parseISO(from)) + 1;
  const previousFrom = shift(from, -length);
  const previousTo = shift(from, -1);
  // Streaks, the heatmap and the patterns look further back than most ranges.
  const streakFrom = shift(today, -(STATS_STREAK_DAYS - 1));
  const historyFrom = earlier(previousFrom, streakFrom);
  const historyTo = to > today ? to : today;
  const topLevel = (columns: string) => db.from('tasks').select(columns).is('parent_id', null);

  const [done, due, open, time] = await Promise.all([
    fetchAll<{ completed_on: string; completed_at: string | null; project_id: string | null }>(
      (first, last) =>
        topLevel('id, completed_on, completed_at, project_id')
          .eq('status', 'done')
          .gte('completed_on', historyFrom)
          .lte('completed_on', historyTo)
          .order('id', { ascending: true })
          .range(first, last),
    ),
    fetchAll<{ status: string; due_date: string }>((first, last) =>
      topLevel('id, status, due_date')
        .gte('due_date', previousFrom)
        .lte('due_date', to)
        .order('id', { ascending: true })
        .range(first, last),
    ),
    fetchAll<{ due_date: string | null }>((first, last) =>
      topLevel('id, due_date')
        .neq('status', 'done')
        .order('id', { ascending: true })
        .range(first, last),
    ),
    trackedTime(db, previousFrom, to, from),
  ]);

  const completedByDay = new Map<string, number>();
  const completedByProject = new Map<string | null, number>();
  for (const task of done) {
    add(completedByDay, task.completed_on, 1);
    if (task.completed_on >= from && task.completed_on <= to) {
      add(completedByProject, task.project_id ?? null, 1);
    }
  }

  const streak = streaks(completedByDay, streakFrom, today);
  const days = perDay(completedByDay, time.byDay, from, to);

  return {
    from,
    to,
    summary: {
      completed_in_range: sumDays(completedByDay, from, to),
      completed_today: completedByDay.get(today) ?? 0,
      open: open.length,
      overdue: open.filter((task) => task.due_date !== null && task.due_date < today).length,
      streak_days: streak.current,
      longest_streak: streak.longest,
      completion_rate: completionRate(due.filter((task) => task.due_date >= from)),
      tracked_seconds: sumDays(time.byDay, from, to),
    },
    focus: {
      sessions: sumDays(time.focusSessionsByDay, from, to),
      seconds: sumDays(time.focusSecondsByDay, from, to),
    },
    previous: {
      from: previousFrom,
      to: previousTo,
      completed: sumDays(completedByDay, previousFrom, previousTo),
      completion_rate: completionRate(due.filter((task) => task.due_date < from)),
      tracked_seconds: sumDays(time.byDay, previousFrom, previousTo),
      focus_sessions: sumDays(time.focusSessionsByDay, previousFrom, previousTo),
    },
    per_day: days,
    heatmap: heatmap(completedByDay, today),
    patterns: patterns(done, today, tz),
    per_project: await perProject(db, completedByProject, time.byProject),
  };
}
