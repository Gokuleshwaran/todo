'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { PRIORITY_OPTIONS } from '@/components/tasks/PriorityFlag';
import { TaskList } from '@/components/tasks/TaskList';
import { useProjects } from '@/hooks/useProjects';
import { useTags } from '@/hooks/useTags';
import { useTaskSearch } from '@/hooks/useTasks';
import { hasSearchFilters, parseSearchFilters, withParam } from '@/lib/searchFilters';
import { CLEAR_SEARCH_EVENT } from './SearchBox';

const fieldClass =
  'w-full rounded-md border border-foreground/20 bg-transparent px-2 py-1.5 text-sm outline-none ' +
  'focus:border-foreground/60';

const STATUS_OPTIONS = [
  { value: 'open', label: 'Open (not done)' },
  { value: 'todo', label: 'To do' },
  { value: 'in_progress', label: 'In progress' },
  { value: 'done', label: 'Done' },
];

/**
 * Search results with filters. Every filter lives in the URL, so a filtered
 * view can be bookmarked and the back button works.
 */
export function SearchView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const filters = parseSearchFilters(searchParams);
  const active = hasSearchFilters(filters);
  const results = useTaskSearch(filters);
  const projects = useProjects();
  const tags = useTags();

  function setFilter(name: string, value: string) {
    router.replace(withParam(searchParams.toString(), name, value));
  }

  function clearFilters() {
    window.dispatchEvent(new Event(CLEAR_SEARCH_EVENT));
    router.replace('/search');
  }

  const count = results.data?.length ?? 0;

  return (
    <div className="flex max-w-2xl flex-col gap-4">
      <div className="flex items-center gap-3">
        <h1 className="flex-1 text-2xl font-semibold tracking-tight">Search</h1>
        {active && (
          <button
            type="button"
            onClick={clearFilters}
            className="rounded-md border border-foreground/20 px-2.5 py-1 text-sm"
          >
            Clear filters
          </button>
        )}
      </div>

      <form
        aria-label="Filters"
        onSubmit={(event) => event.preventDefault()}
        className="grid grid-cols-2 gap-3 sm:grid-cols-3"
      >
        <div className="flex flex-col gap-1">
          <label htmlFor="filter-project" className="text-xs font-medium">
            Project
          </label>
          <select
            id="filter-project"
            value={filters.project_id ?? ''}
            onChange={(event) => setFilter('project_id', event.target.value)}
            className={fieldClass}
          >
            <option value="">Any project</option>
            {projects.data?.map((project) => (
              <option key={project.id} value={project.id}>
                {project.name}
                {project.archived ? ' (archived)' : ''}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="filter-tag" className="text-xs font-medium">
            Tag
          </label>
          <select
            id="filter-tag"
            value={filters.tag_id ?? ''}
            onChange={(event) => setFilter('tag_id', event.target.value)}
            className={fieldClass}
          >
            <option value="">Any tag</option>
            {tags.data?.map((tag) => (
              <option key={tag.id} value={tag.id}>
                {tag.name}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="filter-priority" className="text-xs font-medium">
            Priority
          </label>
          <select
            id="filter-priority"
            value={filters.priority ?? ''}
            onChange={(event) => setFilter('priority', event.target.value)}
            className={fieldClass}
          >
            <option value="">Any priority</option>
            {PRIORITY_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="filter-status" className="text-xs font-medium">
            Status
          </label>
          <select
            id="filter-status"
            value={filters.status ?? ''}
            onChange={(event) => setFilter('status', event.target.value)}
            className={fieldClass}
          >
            <option value="">Any status</option>
            {STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="filter-from" className="text-xs font-medium">
            Due from
          </label>
          <input
            id="filter-from"
            type="date"
            value={filters.from ?? ''}
            max={filters.to}
            onChange={(event) => setFilter('from', event.target.value)}
            className={fieldClass}
          />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="filter-to" className="text-xs font-medium">
            Due to
          </label>
          <input
            id="filter-to"
            type="date"
            value={filters.to ?? ''}
            min={filters.from}
            onChange={(event) => setFilter('to', event.target.value)}
            className={fieldClass}
          />
        </div>
      </form>

      {!active ? (
        <p className="py-4 text-sm opacity-70">
          Type in the search box above or pick a filter to find tasks.
        </p>
      ) : (
        <>
          {results.isSuccess && count > 0 && (
            <p role="status" className="text-sm opacity-70">
              {count} {count === 1 ? 'task' : 'tasks'} found
              {count === 200 ? ' (showing the first 200; narrow the filters to see fewer)' : ''}
            </p>
          )}
          <TaskList
            tasks={results.data}
            isLoading={results.isPending}
            isError={results.isError}
            error={results.error}
            onRetry={() => void results.refetch()}
            emptyMessage="No tasks match. Check the spelling, or remove a filter to widen the search."
          />
        </>
      )}
    </div>
  );
}
