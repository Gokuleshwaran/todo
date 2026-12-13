import type { Task, TaskStatus } from '@todo/shared';

export const BOARD_STATUSES: TaskStatus[] = ['todo', 'in_progress', 'done'];

export const STATUS_LABELS: Record<TaskStatus, string> = {
  todo: 'Todo',
  in_progress: 'In Progress',
  done: 'Done',
};

/** Task ids per column, in display order. */
export type BoardColumns = Record<TaskStatus, string[]>;

/** Splits tasks into the board's columns, each ordered by position, then age. */
export function boardColumns(tasks: Task[]): BoardColumns {
  const columns: BoardColumns = { todo: [], in_progress: [], done: [] };
  const ordered = [...tasks].sort(
    (a, b) => a.position - b.position || a.created_at.localeCompare(b.created_at),
  );
  for (const task of ordered) columns[task.status].push(task.id);
  return columns;
}

/** The column holding `id`; `id` may also be a column itself (an empty column is a drop target). */
export function columnOf(columns: BoardColumns, id: string): TaskStatus | null {
  if ((BOARD_STATUSES as string[]).includes(id)) return id as TaskStatus;
  return BOARD_STATUSES.find((status) => columns[status].includes(id)) ?? null;
}

/** Moves a card into another column, in front of `overId` (or to the end when dropped on the column). */
export function moveToColumn(
  columns: BoardColumns,
  cardId: string,
  to: TaskStatus,
  overId: string,
): BoardColumns {
  const from = columnOf(columns, cardId);
  if (!from || from === to) return columns;

  const target = columns[to];
  const overIndex = target.indexOf(overId);
  const index = overIndex >= 0 ? overIndex : target.length;
  return {
    ...columns,
    [from]: columns[from].filter((id) => id !== cardId),
    [to]: [...target.slice(0, index), cardId, ...target.slice(index)],
  };
}

/** Positions 1..n for a column, in the order shown. */
export function positionsFor(ids: string[]): { id: string; position: number }[] {
  return ids.map((id, index) => ({ id, position: index + 1 }));
}

export interface CardMove {
  id: string;
  status: TaskStatus;
  /** New positions of every card in the column the card ended up in. */
  items: { id: string; position: number }[];
}

/** The task list as it looks once `move` has been saved. */
export function applyCardMove(tasks: Task[], move: CardMove): Task[] {
  const positions = new Map(move.items.map((item) => [item.id, item.position]));
  return tasks.map((task) => {
    const position = positions.get(task.id);
    if (task.id !== move.id && position === undefined) return task;
    return {
      ...task,
      position: position ?? task.position,
      status: task.id === move.id ? move.status : task.status,
    };
  });
}
