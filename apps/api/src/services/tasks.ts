import type { SupabaseClient } from '@supabase/supabase-js';
import {
  BOARD_DONE_DAYS,
  COMPLETED_PAGE_SIZE,
  taskSchema,
  UPCOMING_DAYS,
  type CompleteTaskInput,
  type CreateTaskData,
  type CreateSubtaskData,
  type ListTasksQuery,
  type ReorderTasksInput,
  type Subtask,
  type Task,
  type TaskCounts,
  type TaskCountsQuery,
  type TaskDetail,
  type UpdateTaskData,
} from '@todo/shared';
import { toHttpError } from '../lib/dbError';
import { anchorRule, nextOccurrence } from './recurrence';
import { stopTimerOfTask, trackedSecondsByTask } from './timeEntries';
import { addDays } from '../lib/dates';
import { HttpError } from '../lib/httpError';
import { escapeLike } from '../lib/like';

const TABLE = 'tasks';

const TAG_LINKS = 'task_tags';
/** The most tasks a search returns. */
const SEARCH_LIMIT = 200;
/** The most tasks one calendar range returns. */
const CALENDAR_LIMIT = 1000;

type TaskRow = Record<string, unknown> & { id: string };

function parseTask(
  row: unknown,
  tagIds: string[],
  subtasks: Subtask[] = [],
  trackedSeconds = 0,
): Task {
  return taskSchema.parse({
    ...(row as TaskRow),
    tag_ids: tagIds,
    subtasks,
    tracked_seconds: trackedSeconds,
  });
}

/** Subtasks per parent id, in their display order. */
async function subtasksByParent(
  db: SupabaseClient,
  parentIds: string[],
): Promise<Map<string, Subtask[]>> {
  const byParent = new Map<string, Subtask[]>();
  if (parentIds.length === 0) return byParent;

  const { data, error } = await db
    .from(TABLE)
    .select('id, title, status, position, parent_id')
    .in('parent_id', parentIds)
    .order('position', { ascending: true })
    .order('created_at', { ascending: true });
  if (error) throw toHttpError(error);

  for (const row of (data ?? []) as (Subtask & { parent_id: string })[]) {
    const subtask = { id: row.id, title: row.title, status: row.status, position: row.position };
    byParent.set(row.parent_id, [...(byParent.get(row.parent_id) ?? []), subtask]);
  }
  return byParent;
}

/** Tag ids per task id, for the given tasks. */
async function tagIdsByTask(db: SupabaseClient, taskIds: string[]): Promise<Map<string, string[]>> {
  const byTask = new Map<string, string[]>();
  if (taskIds.length === 0) return byTask;

  const { data, error } = await db
    .from(TAG_LINKS)
    .select('task_id, tag_id')
    .in('task_id', taskIds)
    .order('created_at', { ascending: true });
  if (error) throw toHttpError(error);

  for (const link of (data ?? []) as { task_id: string; tag_id: string }[]) {
    byTask.set(link.task_id, [...(byTask.get(link.task_id) ?? []), link.tag_id]);
  }
  return byTask;
}

/** Turns task rows into tasks, with their tag ids and subtasks. */
export async function withTags(db: SupabaseClient, rows: unknown[]): Promise<Task[]> {
  const taskRows = rows as TaskRow[];
  const ids = taskRows.map((row) => row.id);
  const [tags, subtasks, tracked] = await Promise.all([
    tagIdsByTask(db, ids),
    subtasksByParent(db, ids),
    trackedSecondsByTask(db, ids),
  ]);
  return taskRows.map((row) =>
    parseTask(row, tags.get(row.id) ?? [], subtasks.get(row.id) ?? [], tracked.get(row.id) ?? 0),
  );
}

/** Every tag must exist and belong to the caller (Row Level Security hides the others). */
async function assertOwnTags(db: SupabaseClient, tagIds: string[]): Promise<void> {
  if (tagIds.length === 0) return;

  const { data, error } = await db.from('tags').select('id').in('id', tagIds);
  if (error) throw toHttpError(error);
  if ((data ?? []).length !== tagIds.length) {
    throw new HttpError(400, 'invalid_reference', 'One of the tags does not exist');
  }
}

/**
 * The project must exist and belong to the caller. The foreign key alone is
 * not enough: it is checked without Row Level Security, so it would accept
 * another user's project id.
 */
async function assertOwnProject(db: SupabaseClient, projectId: string | null | undefined) {
  if (!projectId) return;

  const { data, error } = await db.from('projects').select('id').eq('id', projectId).maybeSingle();
  if (error) throw toHttpError(error);
  if (!data) throw new HttpError(400, 'invalid_reference', 'That project does not exist');
}

/** Replaces the tag set of a task. */
async function setTaskTags(db: SupabaseClient, taskId: string, tagIds: string[]): Promise<void> {
  const removed = await db.from(TAG_LINKS).delete().eq('task_id', taskId);
  if (removed.error) throw toHttpError(removed.error);
  if (tagIds.length === 0) return;

  const added = await db
    .from(TAG_LINKS)
    .insert(tagIds.map((tagId) => ({ task_id: taskId, tag_id: tagId })));
  if (added.error) throw toHttpError(added.error);
}

type TaskListRequest = ReturnType<ReturnType<SupabaseClient['from']>['select']>;

function orderFor(view: ListTasksQuery['view'], request: TaskListRequest): TaskListRequest {
  switch (view) {
    case 'completed':
      return request.order('completed_at', { ascending: false });
    case 'board':
      return request
        .order('position', { ascending: true })
        .order('created_at', { ascending: true });
    case 'calendar':
      // Within a day: tasks without a time first, then by time.
      return request
        .order('due_date', { ascending: true })
        .order('due_time', { ascending: true, nullsFirst: true })
        .order('position', { ascending: true })
        .order('created_at', { ascending: true });
    case 'today':
      // Most important first; within a priority the oldest date, then the earliest time.
      return request
        .order('priority', { ascending: true })
        .order('due_date', { ascending: true })
        .order('due_time', { ascending: true, nullsFirst: false })
        .order('created_at', { ascending: true });
    case 'upcoming':
      return request
        .order('due_date', { ascending: true })
        .order('priority', { ascending: true })
        .order('due_time', { ascending: true, nullsFirst: false })
        .order('created_at', { ascending: true });
    default:
      return request
        .order('due_date', { ascending: true, nullsFirst: false })
        .order('position', { ascending: true })
        .order('created_at', { ascending: true });
  }
}

/** Top-level tasks for a list view. Row Level Security limits them to the caller. */
export async function listTasks(db: SupabaseClient, query: ListTasksQuery): Promise<Task[]> {
  if (query.view !== 'board') return queryTasks(db, query);

  // The board is two sets: everything open, and what was completed recently.
  const cutoff = addDays(query.today ?? '', -(BOARD_DONE_DAYS - 1));
  const [open, done] = await Promise.all([
    queryTasks(db, query, (request) => request.neq('status', 'done')),
    queryTasks(db, query, (request) => request.eq('status', 'done').gte('completed_on', cutoff)),
  ]);
  return [...open, ...done].sort(
    (a, b) => a.position - b.position || a.created_at.localeCompare(b.created_at),
  );
}

async function queryTasks(
  db: SupabaseClient,
  query: ListTasksQuery,
  scope: (request: TaskListRequest) => TaskListRequest = (request) => request,
): Promise<Task[]> {
  let request = scope(db.from(TABLE).select('*').is('parent_id', null));

  switch (query.view) {
    case 'today':
      // Due today or earlier, so overdue tasks are included.
      request = request.neq('status', 'done').lte('due_date', query.today ?? '');
      break;
    case 'upcoming':
      request = request
        .neq('status', 'done')
        .gte('due_date', query.today ?? '')
        .lte('due_date', addDays(query.today ?? '', UPCOMING_DAYS - 1));
      break;
    case 'inbox':
      request = request.neq('status', 'done').is('project_id', null);
      break;
    case 'project':
      request = request.neq('status', 'done').eq('project_id', query.project_id ?? '');
      break;
    case 'completed':
      request = request.eq('status', 'done');
      if (query.before) request = request.lt('completed_at', query.before);
      request = request.limit(query.limit ?? COMPLETED_PAGE_SIZE);
      break;
    case 'all':
      request = request.neq('status', 'done');
      break;
    case 'search':
      request = request.limit(SEARCH_LIMIT);
      break;
    case 'calendar':
      // The from / to filters below set the range; done tasks are included.
      request = request.limit(CALENDAR_LIMIT);
      break;
  }

  // Filters narrow whichever view was asked for, and can be combined.
  if (query.search) request = request.ilike('title', `%${escapeLike(query.search)}%`);
  if (query.project_id && query.view !== 'project') {
    request = request.eq('project_id', query.project_id);
  }
  if (query.priority) request = request.eq('priority', query.priority);
  if (query.status === 'open') request = request.neq('status', 'done');
  else if (query.status) request = request.eq('status', query.status);
  if (query.from) request = request.gte('due_date', query.from);
  if (query.to) request = request.lte('due_date', query.to);
  if (query.tag_id) {
    const links = await db.from(TAG_LINKS).select('task_id').eq('tag_id', query.tag_id);
    if (links.error) throw toHttpError(links.error);
    const taskIds = ((links.data ?? []) as { task_id: string }[]).map((link) => link.task_id);
    if (taskIds.length === 0) return [];
    request = request.in('id', taskIds);
  }

  const { data, error } = await orderFor(query.view, request);
  if (error) throw toHttpError(error);
  return withTags(db, data ?? []);
}

export async function countTasks(db: SupabaseClient, query: TaskCountsQuery): Promise<TaskCounts> {
  const open = () => db.from(TABLE).select('id').is('parent_id', null).neq('status', 'done');

  const [inbox, today, overdue] = await Promise.all([
    open().is('project_id', null),
    open().lte('due_date', query.today),
    open().lt('due_date', query.today),
  ]);
  if (inbox.error) throw toHttpError(inbox.error);
  if (today.error) throw toHttpError(today.error);
  if (overdue.error) throw toHttpError(overdue.error);

  return {
    inbox: inbox.data?.length ?? 0,
    today: today.data?.length ?? 0,
    overdue: overdue.data?.length ?? 0,
  };
}

export async function createTask(db: SupabaseClient, input: CreateTaskData): Promise<Task> {
  // user_id, status ('todo') and priority (4) come from the column defaults.
  const { tag_ids: tagIds = [], ...fields } = input;
  await assertOwnProject(db, fields.project_id);
  await assertOwnTags(db, tagIds);
  if (fields.recurrence && fields.due_date) {
    fields.recurrence = anchorRule(fields.recurrence, fields.due_date);
  }

  const { data, error } = await db.from(TABLE).insert(fields).select('*').single();
  if (error) throw toHttpError(error);

  const row = data as TaskRow;
  await setTaskTags(db, row.id, tagIds);
  return parseTask(row, tagIds);
}

/** Adds a step to a task. Steps are one level deep: a subtask cannot have its own. */
export async function createSubtask(
  db: SupabaseClient,
  parentId: string,
  input: CreateSubtaskData,
): Promise<Task> {
  const parent = await findTask(db, parentId);
  if (parent.parent_id) {
    throw new HttpError(400, 'invalid_parent', 'A subtask cannot have subtasks of its own');
  }

  // New steps go to the end.
  const last = Math.max(0, ...parent.subtasks.map((subtask) => subtask.position));
  const { data, error } = await db
    .from(TABLE)
    .insert({ title: input.title, parent_id: parentId, position: last + 1 })
    .select('*')
    .single();
  if (error) throw toHttpError(error);
  return parseTask(data, []);
}

async function findTask(db: SupabaseClient, id: string): Promise<Task> {
  const { data, error } = await db.from(TABLE).select('*').eq('id', id).maybeSingle();
  if (error) throw toHttpError(error);
  // Another user's task is invisible under Row Level Security, so it is a 404 too.
  if (!data) throw new HttpError(404, 'task_not_found', 'Task not found');
  const [task] = await withTags(db, [data]);
  if (!task) throw new HttpError(404, 'task_not_found', 'Task not found');
  return task;
}

export async function getTask(db: SupabaseClient, id: string): Promise<TaskDetail> {
  const task = await findTask(db, id);
  return { ...task, subtask_count: task.subtasks.length };
}

export async function updateTask(
  db: SupabaseClient,
  id: string,
  input: UpdateTaskData,
): Promise<Task> {
  const existing = await findTask(db, id);
  const { tag_ids: tagIds, today, ...patch } = input;
  /** Columns that follow from the request without being part of it. */
  let derived: Record<string, unknown> = {};

  // A new reminder time arms the reminder again.
  if (patch.remind_at !== undefined) {
    // Stored in one format, whatever offset the browser sent.
    if (patch.remind_at) patch.remind_at = new Date(patch.remind_at).toISOString();
    derived = { reminded_at: null };
  }

  // Moving to Done completes the task; moving out of Done reopens it.
  if (patch.status !== undefined && patch.status !== existing.status) {
    if (patch.status === 'done') {
      derived = { ...derived, ...(await completeChanges(db, existing, today ?? '')) };
    } else if (existing.status === 'done') {
      derived = { ...derived, completed_at: null, completed_on: null };
    }
  }

  // A time only makes sense with a date: clearing the date clears the time.
  if (patch.due_date === null) {
    patch.due_time = null;
  }
  const dueDate = patch.due_date === undefined ? existing.due_date : patch.due_date;
  if (patch.due_time && !dueDate) {
    throw new HttpError(400, 'validation_error', 'Request validation failed', [
      { path: 'body.due_time', message: 'A due time needs a due date' },
    ]);
  }

  // A repeat rule needs a date to count from, and only top-level tasks repeat.
  const recurrence = patch.recurrence === undefined ? existing.recurrence : patch.recurrence;
  if (patch.recurrence && existing.parent_id) {
    throw new HttpError(400, 'validation_error', 'Request validation failed', [
      { path: 'body.recurrence', message: 'A subtask cannot repeat' },
    ]);
  }
  if (recurrence && !dueDate) {
    throw new HttpError(400, 'validation_error', 'Request validation failed', [
      { path: 'body.recurrence', message: 'A repeating task needs a due date' },
    ]);
  }
  if (recurrence && dueDate && (patch.recurrence !== undefined || patch.due_date !== undefined)) {
    patch.recurrence = anchorRule(recurrence, dueDate);
  }

  await assertOwnProject(db, patch.project_id);
  if (tagIds) await assertOwnTags(db, tagIds);

  let row: unknown = existing;
  // A request that only changes tags has no task columns to update.
  if (Object.keys(patch).length > 0) {
    const { data, error } = await db
      .from(TABLE)
      .update({ ...patch, ...derived })
      .eq('id', id)
      .select('*')
      .single();
    if (error) throw toHttpError(error);
    row = data;
  }

  if (tagIds) await setTaskTags(db, id, tagIds);
  return parseTask(row, tagIds ?? existing.tag_ids, existing.subtasks, existing.tracked_seconds);
}

/**
 * The fields that change when a task is completed or reopened. Kept in one
 * place so the board and recurrence features complete tasks the same way.
 */
export function completionPatch(
  completed: boolean,
  today: string,
  now: Date = new Date(),
): Pick<Task, 'status' | 'completed_at' | 'completed_on'> {
  return completed
    ? { status: 'done', completed_at: now.toISOString(), completed_on: today }
    : { status: 'todo', completed_at: null, completed_on: null };
}

/**
 * Creates the follow-up of a repeating task: same details, tags and repeat
 * rule, the next due date, and its subtasks again, all not done.
 */
async function createNextOccurrence(db: SupabaseClient, task: Task, today: string): Promise<void> {
  if (!task.recurrence || !task.due_date) return;

  const { data, error } = await db
    .from(TABLE)
    .insert({
      title: task.title,
      description: task.description,
      priority: task.priority,
      project_id: task.project_id,
      due_date: nextOccurrence(task.due_date, task.recurrence, today),
      due_time: task.due_time,
      recurrence: task.recurrence,
      position: task.position,
    })
    .select('*')
    .single();
  if (error) throw toHttpError(error);
  const next = data as TaskRow;

  await setTaskTags(db, next.id, task.tag_ids);

  if (task.subtasks.length > 0) {
    const copied = await db.from(TABLE).insert(
      task.subtasks.map((subtask) => ({
        title: subtask.title,
        position: subtask.position,
        parent_id: next.id,
      })),
    );
    if (copied.error) throw toHttpError(copied.error);
  }
}

/**
 * Everything that changes when a task is completed, whichever endpoint did it.
 * A repeating task hands its rule on to a new task: the finished one keeps its
 * history but loses the rule, so reopening and completing it again cannot
 * create a second copy. A timer running on the task is stopped and its
 * reminder is cancelled.
 */
async function completeChanges(
  db: SupabaseClient,
  task: Task,
  today: string,
): Promise<Record<string, unknown>> {
  const repeats = Boolean(task.recurrence && task.due_date);
  if (repeats) await createNextOccurrence(db, task, today);
  await stopTimerOfTask(db, task.id);
  return {
    ...completionPatch(true, today),
    // A finished task needs no reminder.
    remind_at: null,
    ...(repeats ? { recurrence: null } : {}),
  };
}

/** Saves new positions for several tasks at once (drag and drop on the board). */
export async function reorderTasks(
  db: SupabaseClient,
  input: ReorderTasksInput,
): Promise<ReorderTasksInput['items']> {
  const ids = input.items.map((item) => item.id);
  const found = await db.from(TABLE).select('id').in('id', ids);
  if (found.error) throw toHttpError(found.error);
  // Another user's task is invisible under Row Level Security.
  if ((found.data ?? []).length !== ids.length) {
    throw new HttpError(404, 'task_not_found', 'Task not found');
  }

  const results = await Promise.all(
    input.items.map((item) => db.from(TABLE).update({ position: item.position }).eq('id', item.id)),
  );
  for (const result of results) {
    if (result.error) throw toHttpError(result.error);
  }
  return input.items;
}

export async function setTaskCompleted(
  db: SupabaseClient,
  id: string,
  input: CompleteTaskInput,
): Promise<Task> {
  const existing = await findTask(db, id);

  // Completing a finished task again keeps its original completion time.
  if ((existing.status === 'done') === input.completed) {
    return existing;
  }

  const patch = input.completed
    ? await completeChanges(db, existing, input.today)
    : completionPatch(false, input.today);
  const { data, error } = await db.from(TABLE).update(patch).eq('id', id).select('*').single();
  if (error) throw toHttpError(error);
  // Completing stops the task's timer, which adds to its tracked time.
  const tracked = await trackedSecondsByTask(db, [id]);
  return parseTask(data, existing.tag_ids, existing.subtasks, tracked.get(id) ?? 0);
}

/** Subtasks, tag links and time entries go with the task through the database's cascades. */
export async function deleteTask(db: SupabaseClient, id: string): Promise<void> {
  await findTask(db, id);

  const { error } = await db.from(TABLE).delete().eq('id', id);
  if (error) throw toHttpError(error);
}
