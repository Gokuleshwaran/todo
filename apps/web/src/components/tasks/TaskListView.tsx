'use client';

import type { ReactNode } from 'react';
import { useTasks, type TaskListParams } from '@/hooks/useTasks';
import { AddTaskInput } from './AddTaskInput';
import { TaskList } from './TaskList';

interface TaskListViewProps {
  title: string;
  view: 'inbox' | 'completed' | 'project';
  emptyMessage: string;
  /** Required for the project view. */
  projectId?: string;
  /** Colour dot shown before the title. */
  titleColor?: string;
  /** Buttons shown next to the title. */
  actions?: ReactNode;
  /** A short note under the title. */
  notice?: string;
}

/** A page-level list of tasks. Active views get the "Add task" input on top. */
export function TaskListView({
  title,
  view,
  emptyMessage,
  projectId,
  titleColor,
  actions,
  notice,
}: TaskListViewProps) {
  const list: TaskListParams = { view };
  if (view === 'project') list.project_id = projectId;
  const tasks = useTasks(list);

  return (
    <div className="flex max-w-2xl flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        {titleColor && (
          <span
            aria-hidden="true"
            style={{ backgroundColor: titleColor }}
            className="h-3 w-3 shrink-0 rounded-full"
          />
        )}
        <h1 className="min-w-0 flex-1 break-words text-2xl font-semibold tracking-tight">
          {title}
        </h1>
        {actions && <div className="flex gap-2">{actions}</div>}
      </div>
      {notice && <p className="text-sm opacity-70">{notice}</p>}
      {/* A task added in a project belongs to it; one added in the Inbox has no project or date. */}
      {view !== 'completed' && (
        <AddTaskInput
          list={list}
          defaults={view === 'project' && projectId ? { project_id: projectId } : undefined}
        />
      )}
      <TaskList
        tasks={tasks.data}
        isLoading={tasks.isPending}
        isError={tasks.isError}
        onRetry={() => void tasks.refetch()}
        emptyMessage={emptyMessage}
      />
    </div>
  );
}
