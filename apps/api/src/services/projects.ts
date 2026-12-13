import type { SupabaseClient } from '@supabase/supabase-js';
import {
  projectSchema,
  type CreateProjectData,
  type ListProjectsQuery,
  type Project,
  type ProjectWithCount,
  type UpdateProjectData,
} from '@todo/shared';
import { toHttpError } from '../lib/dbError';
import { HttpError } from '../lib/httpError';

const TABLE = 'projects';

function parseProject(row: unknown): Project {
  return projectSchema.parse(row);
}

async function findProject(db: SupabaseClient, id: string): Promise<Project> {
  const { data, error } = await db.from(TABLE).select('*').eq('id', id).maybeSingle();
  if (error) throw toHttpError(error);
  // Another user's project is invisible under Row Level Security, so it is a 404 too.
  if (!data) throw new HttpError(404, 'project_not_found', 'Project not found');
  return parseProject(data);
}

/** Open top-level tasks per project id. */
async function openTaskCounts(
  db: SupabaseClient,
  projectIds: string[],
): Promise<Map<string, number>> {
  const counts = new Map<string, number>();
  if (projectIds.length === 0) return counts;

  const { data, error } = await db
    .from('tasks')
    .select('project_id')
    .in('project_id', projectIds)
    .neq('status', 'done')
    .is('parent_id', null);
  if (error) throw toHttpError(error);

  for (const row of (data ?? []) as { project_id: string }[]) {
    counts.set(row.project_id, (counts.get(row.project_id) ?? 0) + 1);
  }
  return counts;
}

export async function listProjects(
  db: SupabaseClient,
  query: ListProjectsQuery,
): Promise<ProjectWithCount[]> {
  let request = db.from(TABLE).select('*');
  if (!query.include_archived) request = request.eq('archived', false);

  const { data, error } = await request
    .order('position', { ascending: true })
    .order('created_at', { ascending: true });
  if (error) throw toHttpError(error);

  const projects = (data ?? []).map(parseProject);
  const counts = await openTaskCounts(
    db,
    projects.map((project) => project.id),
  );
  return projects.map((project) => ({ ...project, open_task_count: counts.get(project.id) ?? 0 }));
}

export async function createProject(
  db: SupabaseClient,
  input: CreateProjectData,
): Promise<Project> {
  // user_id, colour (grey) and archived (false) come from the column defaults.
  const { data, error } = await db.from(TABLE).insert(input).select('*').single();
  if (error) throw toHttpError(error);
  return parseProject(data);
}

export async function updateProject(
  db: SupabaseClient,
  id: string,
  input: UpdateProjectData,
): Promise<Project> {
  await findProject(db, id);

  const { data, error } = await db.from(TABLE).update(input).eq('id', id).select('*').single();
  if (error) throw toHttpError(error);
  return parseProject(data);
}

/** The project's tasks stay: the foreign key sets their project to null, which is the Inbox. */
export async function deleteProject(db: SupabaseClient, id: string): Promise<void> {
  await findProject(db, id);

  const { error } = await db.from(TABLE).delete().eq('id', id);
  if (error) throw toHttpError(error);
}
