'use client';

import { createContext, useContext, useState, type ReactNode } from 'react';
import type { Task } from '@todo/shared';
import { useTask } from '@/hooks/useTasks';
import { DeleteTaskDialog } from './DeleteTaskDialog';
import { TaskDetailDialog } from './TaskDetailDialog';

const TaskOpenerContext = createContext<((taskId: string) => void) | null>(null);

/** Opens a task's detail dialog from anywhere, by id (used by reminders). */
export function useOpenTask(): (taskId: string) => void {
  const open = useContext(TaskOpenerContext);
  if (!open) throw new Error('useOpenTask must be used inside TaskOpenerProvider');
  return open;
}

/** Holds the task opened through useOpenTask and shows its dialog above the current page. */
export function TaskOpenerProvider({ children }: { children: ReactNode }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Task | null>(null);
  const task = useTask(openId);

  return (
    <TaskOpenerContext.Provider value={setOpenId}>
      {children}
      {openId && task.data && (
        <TaskDetailDialog
          key={task.data.id}
          task={task.data}
          onClose={() => setOpenId(null)}
          onDelete={() => setDeleteTarget(task.data)}
        />
      )}
      {deleteTarget && (
        <DeleteTaskDialog
          key={deleteTarget.id}
          task={deleteTarget}
          onClose={() => setDeleteTarget(null)}
        />
      )}
    </TaskOpenerContext.Provider>
  );
}
