'use client';

import { useLocalToday } from '@/hooks/useLocalToday';
import { useTasks, type TaskListParams } from '@/hooks/useTasks';
import { AddTaskInput } from './AddTaskInput';
import { TaskList } from './TaskList';

interface TaskListViewProps {
  title: string;
  view: 'today' | 'inbox' | 'completed';
  emptyMessage: string;
}

/** A page-level list of tasks. Active views get the "Add task" input on top. */
export function TaskListView({ title, view, emptyMessage }: TaskListViewProps) {
  // "Today" is the user's local day, worked out in the browser and sent to the API.
  const today = useLocalToday();
  const needsToday = view === 'today';
  const ready = !needsToday || today !== null;
  const list: TaskListParams = needsToday ? { view, today: today ?? undefined } : { view };
  const tasks = useTasks(list, { enabled: ready });

  return (
    <div className="flex max-w-2xl flex-col gap-4">
      <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      {/* From Today a new task is due today; from the Inbox it has no project. */}
      {ready && view !== 'completed' && (
        <AddTaskInput
          list={list}
          defaults={needsToday && today ? { due_date: today } : undefined}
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
