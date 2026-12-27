'use client';

import type { Task } from '@todo/shared';
import { useProjects } from '@/hooks/useProjects';
import { useCompletedTasks } from '@/hooks/useTasks';
import { clockTime, dayHeading } from '@/lib/dates';
import { TaskList } from './TaskList';

interface DayGroup {
  day: string;
  tasks: Task[];
}

/** Groups tasks (already newest first) by the local day they were completed on. */
function groupByDay(tasks: Task[]): DayGroup[] {
  const groups: DayGroup[] = [];
  for (const task of tasks) {
    const day = task.completed_on ?? 'unknown';
    const last = groups.at(-1);
    if (last && last.day === day) last.tasks.push(task);
    else groups.push({ day, tasks: [task] });
  }
  return groups;
}

/** Finished tasks, newest first, grouped by completion date. Unticking a task reopens it. */
export function CompletedView() {
  const completed = useCompletedTasks();
  const projects = useProjects();

  const tasks = completed.data?.pages.flat();
  const projectNames = new Map(projects.data?.map((project) => [project.id, project.name]));

  function renderMeta(task: Task) {
    const project = task.project_id ? (projectNames.get(task.project_id) ?? null) : 'Inbox';
    return (
      <span className="shrink-0 text-xs opacity-60">
        {project && <span>{project} · </span>}
        {task.completed_at && (
          <time dateTime={task.completed_at}>{clockTime(task.completed_at)}</time>
        )}
      </span>
    );
  }

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <h1 className="text-2xl font-semibold tracking-tight">Completed</h1>

      {!tasks || tasks.length === 0 ? (
        <TaskList
          tasks={tasks}
          isLoading={completed.isPending}
          isError={completed.isError}
          error={completed.error}
          onRetry={() => void completed.refetch()}
          emptyMessage="No completed tasks yet. Finish one and it shows up here."
        />
      ) : (
        groupByDay(tasks).map((group) => {
          const headingId = `completed-${group.day}`;
          return (
            <section key={group.day} aria-labelledby={headingId} className="flex flex-col">
              <h2 id={headingId} className="text-sm font-semibold">
                {group.day === 'unknown'
                  ? 'Earlier'
                  : `${dayHeading(group.day)} ${group.day.slice(0, 4)}`}
              </h2>
              <TaskList
                tasks={group.tasks}
                isLoading={false}
                isError={false}
                onRetry={() => void completed.refetch()}
                emptyMessage=""
                renderMeta={renderMeta}
              />
            </section>
          );
        })
      )}

      {completed.hasNextPage && (
        <button
          type="button"
          onClick={() => void completed.fetchNextPage()}
          disabled={completed.isFetchingNextPage}
          className="self-start rounded-md border border-foreground/20 px-3 py-2 text-sm disabled:opacity-60"
        >
          {completed.isFetchingNextPage ? 'Loading…' : 'Load more'}
        </button>
      )}
      {completed.isFetchNextPageError && (
        <p role="alert" className="text-sm text-danger">
          Could not load older tasks. Try again.
        </p>
      )}
    </div>
  );
}
