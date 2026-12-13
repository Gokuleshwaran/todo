import type { SupabaseClient } from '@supabase/supabase-js';
import { taskSchema, type CreateTaskData, type ListTasksQuery, type Task } from '@todo/shared';
import { toHttpError } from '../lib/dbError';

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
