'use client';

import { useMemo, useState } from 'react';
import {
  closestCorners,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import { arrayMove, sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import type { Task, TaskStatus } from '@todo/shared';
import { DeleteTaskDialog } from '@/components/tasks/DeleteTaskDialog';
import { TaskDetailDialog } from '@/components/tasks/TaskDetailDialog';
import { useToast } from '@/components/ui/ToastProvider';
import { useMoveCard } from '@/hooks/useBoard';
import { useLocalToday } from '@/hooks/useLocalToday';
import { useProjects } from '@/hooks/useProjects';
import { useTasks, type TaskListParams } from '@/hooks/useTasks';
import {
  BOARD_STATUSES,
  boardColumns,
  columnOf,
  moveToColumn,
  positionsFor,
  type BoardColumns,
} from '@/lib/board';
import { BoardCard } from './BoardCard';
import { BoardColumn } from './BoardColumn';

/**
 * The arrangement shown instead of the saved one: while a card is dragged,
 * and after a drop until the task list has taken the change over. It only
 * counts for the task list it was made from.
 */
interface Draft {
  base: Task[] | undefined;
  columns: BoardColumns;
}

/** Kanban board: Todo, In Progress and Done, with drag and drop between and within columns. */
export function BoardView() {
  const today = useLocalToday();
  const [projectId, setProjectId] = useState('');
  const list: TaskListParams = {
    view: 'board',
    today: today ?? undefined,
    project_id: projectId || undefined,
  };
  const tasks = useTasks(list, { enabled: today !== null });
  const projects = useProjects();
  const moveCard = useMoveCard();
  const toast = useToast();

  const [draft, setDraft] = useState<Draft | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const sensors = useSensors(
    // A small distance before a drag starts keeps clicks on a card working.
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const saved = useMemo(() => boardColumns(tasks.data ?? []), [tasks.data]);
  const byId = useMemo(
    () => new Map((tasks.data ?? []).map((task) => [task.id, task])),
    [tasks.data],
  );
  const projectsById = useMemo(
    () => new Map((projects.data ?? []).map((project) => [project.id, project])),
    [projects.data],
  );
  const columns = draft && draft.base === tasks.data ? draft.columns : saved;

  /** Saves where a card ended up; `order` is its column from top to bottom. */
  function commit(cardId: string, status: TaskStatus, order: string[]) {
    const task = byId.get(cardId);
    if (!task || !today) return false;

    const statusChanged = task.status !== status;
    const sameOrder = saved[status].join() === order.join();
    if (!statusChanged && sameOrder) return false;

    moveCard(
      { id: cardId, status, statusChanged, today, items: positionsFor(order) },
      {
        onSuccess: () => {
          if (statusChanged && status === 'done' && task.recurrence) {
            toast({ message: 'Task completed. The next occurrence has been added.' });
          }
        },
        onError: () =>
          toast({ tone: 'error', message: 'Could not move the card. It is back where it was.' }),
      },
    );
    return true;
  }

  function handleDragStart({ active }: DragStartEvent) {
    setActiveId(String(active.id));
    setDraft({ base: tasks.data, columns: saved });
  }

  function handleDragOver({ active, over }: DragOverEvent) {
    if (!over) return;
    const cardId = String(active.id);
    const overId = String(over.id);

    setDraft((current) => {
      if (!current) return current;
      const to = columnOf(current.columns, overId);
      if (!to) return current;
      // Within a column the sortable list shows the gap itself; only a change of column is tracked here.
      const next = moveToColumn(current.columns, cardId, to, overId);
      return next === current.columns ? current : { ...current, columns: next };
    });
  }

  function handleDragEnd({ active, over }: DragEndEvent) {
    const cardId = String(active.id);
    setActiveId(null);
    if (!over || !draft) {
      setDraft(null);
      return;
    }

    let next = draft.columns;
    const column = columnOf(next, cardId);
    if (!column) {
      setDraft(null);
      return;
    }
    const from = next[column].indexOf(cardId);
    const to = next[column].indexOf(String(over.id));
    if (to >= 0 && from !== to) {
      next = { ...next, [column]: arrayMove(next[column], from, to) };
    }

    // Keep showing the dropped arrangement until the saved list has caught up.
    setDraft(commit(cardId, column, next[column]) ? { base: tasks.data, columns: next } : null);
  }

  function handleMoveTo(task: Task, status: TaskStatus) {
    commit(task.id, status, [...saved[status], task.id]);
  }

  const activeTask = activeId ? byId.get(activeId) : undefined;
  const openTask = openId ? byId.get(openId) : undefined;
  const deleteTarget = deleteId ? byId.get(deleteId) : undefined;
  const activeProjects = (projects.data ?? []).filter(
    (project) => !project.archived || project.id === projectId,
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">Board</h1>
        <div className="flex items-center gap-2 text-sm">
          <label htmlFor="board-project">Project</label>
          <select
            id="board-project"
            value={projectId}
            onChange={(event) => setProjectId(event.target.value)}
            className="rounded-md border border-foreground/20 bg-transparent px-3 py-1.5 text-sm"
          >
            <option value="">All projects</option>
            {activeProjects.map((project) => (
              <option key={project.id} value={project.id}>
                {project.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {(tasks.isPending || today === null) && (
        <p role="status" className="py-4 text-sm opacity-70">
          Loading the board…
        </p>
      )}

      {tasks.isError && (
        <div role="alert" className="flex items-center gap-3 py-4 text-sm text-danger">
          <span>Could not load the board.</span>
          <button type="button" onClick={() => void tasks.refetch()} className="underline">
            Try again
          </button>
        </div>
      )}

      {tasks.data && (
        <>
          {tasks.data.length === 0 && (
            <p className="text-sm opacity-70">
              No tasks here yet. Add one with Quick add and it appears under Todo.
            </p>
          )}
          <p className="sr-only" id="board-help">
            To move a card with the keyboard, focus it, press Space, use the arrow keys, and press
            Space again to drop it. Each card also has buttons that move it to the next column.
          </p>
          <DndContext
            id="board"
            sensors={sensors}
            collisionDetection={closestCorners}
            onDragStart={handleDragStart}
            onDragOver={handleDragOver}
            onDragEnd={handleDragEnd}
            onDragCancel={() => {
              setActiveId(null);
              setDraft(null);
            }}
          >
            <div className="flex snap-x gap-4 overflow-x-auto pb-2" aria-describedby="board-help">
              {BOARD_STATUSES.map((status) => (
                <BoardColumn
                  key={status}
                  status={status}
                  tasks={columns[status].flatMap((id) => byId.get(id) ?? [])}
                  projects={projectsById}
                  today={today}
                  onOpen={(task) => setOpenId(task.id)}
                  onMoveTo={handleMoveTo}
                />
              ))}
            </div>
            <DragOverlay>
              {activeTask && (
                <BoardCard
                  task={activeTask}
                  project={
                    activeTask.project_id ? projectsById.get(activeTask.project_id) : undefined
                  }
                  today={today}
                />
              )}
            </DragOverlay>
          </DndContext>
        </>
      )}

      {openTask && (
        <TaskDetailDialog
          key={openTask.id}
          task={openTask}
          onClose={() => setOpenId(null)}
          onDelete={() => setDeleteId(openTask.id)}
        />
      )}
      {deleteTarget && (
        <DeleteTaskDialog
          key={deleteTarget.id}
          task={deleteTarget}
          onClose={() => setDeleteId(null)}
        />
      )}
    </div>
  );
}
