import type { TaskStatusFilter } from '@todo/shared';

/** The filters of the search page, as they are kept in the URL. */
export interface SearchFilters {
  q?: string;
  project_id?: string;
  tag_id?: string;
  priority?: number;
  status?: TaskStatusFilter;
  from?: string;
  to?: string;
}

interface ParamSource {
  get(name: string): string | null;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const STATUSES: TaskStatusFilter[] = ['open', 'todo', 'in_progress', 'done'];

/** Reads the filters from URL parameters, dropping anything malformed (a hand-edited link). */
export function parseSearchFilters(params: ParamSource): SearchFilters {
  const filters: SearchFilters = {};

  const q = params.get('q')?.trim();
  if (q) filters.q = q.slice(0, 200);

  const projectId = params.get('project_id');
  if (projectId && UUID.test(projectId)) filters.project_id = projectId;

  const tagId = params.get('tag_id');
  if (tagId && UUID.test(tagId)) filters.tag_id = tagId;

  const priority = Number(params.get('priority'));
  if ([1, 2, 3, 4].includes(priority)) filters.priority = priority;

  const status = params.get('status') as TaskStatusFilter | null;
  if (status && STATUSES.includes(status)) filters.status = status;

  const from = params.get('from');
  if (from && DATE.test(from)) filters.from = from;

  const to = params.get('to');
  if (to && DATE.test(to)) filters.to = to;

  return filters;
}

export function hasSearchFilters(filters: SearchFilters): boolean {
  return Object.keys(filters).length > 0;
}

/** The query string the API expects (`q` is called `search` there). */
export function searchApiQuery(filters: SearchFilters): string {
  const query = new URLSearchParams({ view: 'search' });
  if (filters.q) query.set('search', filters.q);
  if (filters.project_id) query.set('project_id', filters.project_id);
  if (filters.tag_id) query.set('tag_id', filters.tag_id);
  if (filters.priority) query.set('priority', String(filters.priority));
  if (filters.status) query.set('status', filters.status);
  if (filters.from) query.set('from', filters.from);
  if (filters.to) query.set('to', filters.to);
  return query.toString();
}

/** The current URL parameters with one of them set, or removed when the value is empty. */
export function withParam(current: string, name: string, value: string): string {
  const params = new URLSearchParams(current);
  if (value) params.set(name, value);
  else params.delete(name);
  const query = params.toString();
  return query ? `/search?${query}` : '/search';
}
