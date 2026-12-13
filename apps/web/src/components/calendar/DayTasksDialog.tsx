'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { format, parseISO } from 'date-fns';
import type { Task } from '@todo/shared';
import { AddTaskInput } from '@/components/tasks/AddTaskInput';
import type { TaskListParams } from '@/hooks/useTasks';

interface DayTasksDialogProps {
  date: string;
  tasks: Task[];
  /** The calendar range on screen, so a task added here shows up at once. */
  list: TaskListParams;
  renderTask: (task: Task) => ReactNode;
  onClose: () => void;
}

/** Every task of one day; opened from "+N more" in the month grid. */
export function DayTasksDialog({ date, tasks, list, renderTask, onClose }: DayTasksDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      aria-labelledby="day-tasks-title"
      className="m-auto w-full max-w-sm rounded-lg border border-foreground/20 bg-background p-0 text-foreground backdrop:bg-black/40"
    >
      <div className="flex flex-col gap-3 p-6">
        <h2 id="day-tasks-title" className="text-lg font-semibold">
          {format(parseISO(date), 'EEEE d MMMM')}
        </h2>
        {tasks.length === 0 ? (
          <p className="text-sm opacity-70">No tasks on this day.</p>
        ) : (
          <ul className="flex flex-col gap-1">
            {tasks.map((task) => (
              <li key={task.id}>{renderTask(task)}</li>
            ))}
          </ul>
        )}
        <AddTaskInput list={list} defaults={{ due_date: date }} label="Add a task on this day" />
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          className="self-end rounded-md border border-foreground/20 px-3 py-2 text-sm"
        >
          Close
        </button>
      </div>
    </dialog>
  );
}
