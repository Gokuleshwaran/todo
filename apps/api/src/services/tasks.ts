import type { SupabaseClient } from '@supabase/supabase-js';
import {
  taskSchema,
  type CompleteTaskInput,
  type CreateTaskData,
  type ListTasksQuery,
  type Task,
  type TaskDetail,
  type UpdateTaskData,
} from '@todo/shared';
import { toHttpError } from '../lib/dbError';
import { HttpError } from '../lib/httpError';

const TABLE = 'tasks';

function parseTask(row: unknown): Task {
  return taskSchema.parse(row);
}

/** Top-level tasks for a list view. Row Level Security limits them to the caller. */
export async function listTasks(db: SupabaseClient, query: ListTasksQuery): Promise<Task[]> {
  let request = db.from(TABLE).select('*').is('parent_id', null);

  switch (query.view) {
    case 'today':
      // Due today or earlier, so overdue tasks are included.
      request = request.neq('status', 'done').lte('due_date', query.today ?? '');
      break;
    case 'inbox':
      request = request.neq('status', 'done').is('project_id', null);
      break;
    case 'project':
      request = request.neq('status', 'done').eq('project_id', query.project_id ?? '');
      break;
    case 'completed':
      request = request.eq('status', 'done');
      break;
    case 'all':
      request = request.neq('status', 'done');
      break;
  }

  const ordered =
    query.view === 'completed'
      ? request.order('completed_at', { ascending: false })
      : request
          .order('due_date', { ascending: true, nullsFirst: false })
          .order('position', { ascending: true })
          .order('created_at', { ascending: true });

  const { data, error } = await ordered;
  if (error) throw toHttpError(error);
  return (data ?? []).map(parseTask);
}

export async function createTask(db: SupabaseClient, input: CreateTaskData): Promise<Task> {
  // user_id, status ('todo') and priority (4) come from the column defaults.
  const { data, error } = await db.from(TABLE).insert(input).select('*').single();
  if (error) throw toHttpError(error);
  return parseTask(data);
}

async function findTask(db: SupabaseClient, id: string): Promise<Task> {
  const { data, error } = await db.from(TABLE).select('*').eq('id', id).maybeSingle();
  if (error) throw toHttpError(error);
  // Another user's task is invisible under Row Level Security, so it is a 404 too.
  if (!data) throw new HttpError(404, 'task_not_found', 'Task not found');
  return parseTask(data);
}

export async function getTask(db: SupabaseClient, id: string): Promise<TaskDetail> {
  const task = await findTask(db, id);

  const { data, error } = await db.from(TABLE).select('id').eq('parent_id', id);
  if (error) throw toHttpError(error);

  return { ...task, subtask_count: data?.length ?? 0 };
}

export async function updateTask(
  db: SupabaseClient,
  id: string,
  input: UpdateTaskData,
): Promise<Task> {
  const existing = await findTask(db, id);
  const patch: UpdateTaskData = { ...input };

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

  const { data, error } = await db.from(TABLE).update(patch).eq('id', id).select('*').single();
  if (error) throw toHttpError(error);
  return parseTask(data);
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

  const { data, error } = await db
    .from(TABLE)
    .update(completionPatch(input.completed, input.today))
    .eq('id', id)
    .select('*')
    .single();
  if (error) throw toHttpError(error);
  return parseTask(data);
}

/** Subtasks, tag links and time entries go with the task through the database's cascades. */
export async function deleteTask(db: SupabaseClient, id: string): Promise<void> {
  await findTask(db, id);

  const { error } = await db.from(TABLE).delete().eq('id', id);
  if (error) throw toHttpError(error);
}
