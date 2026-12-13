import { describe, expect, it } from 'vitest';
import type { Task } from '@todo/shared';
import {
  applyCardMove,
  boardColumns,
  columnOf,
  moveToColumn,
  positionsFor,
} from '../src/lib/board';

function task(id: string, status: Task['status'], position: number, created = '2026-12-01'): Task {
  return { id, status, position, created_at: created } as Task;
}

const tasks = [
  task('b', 'todo', 2),
  task('a', 'todo', 1),
  task('c', 'in_progress', 0, '2026-12-02'),
  task('d', 'in_progress', 0, '2026-12-01'),
  task('e', 'done', 1),
];

describe('boardColumns', () => {
  it('groups by status and orders by position, then age', () => {
    expect(boardColumns(tasks)).toEqual({ todo: ['a', 'b'], in_progress: ['d', 'c'], done: ['e'] });
  });
});

describe('columnOf', () => {
  const columns = boardColumns(tasks);

  it('finds the column of a card, and treats a column id as itself', () => {
    expect(columnOf(columns, 'c')).toBe('in_progress');
    expect(columnOf(columns, 'done')).toBe('done');
    expect(columnOf(columns, 'missing')).toBeNull();
  });
});

describe('moveToColumn', () => {
  const columns = boardColumns(tasks);

  it('puts the card in front of the card it is over', () => {
    expect(moveToColumn(columns, 'a', 'in_progress', 'c')).toEqual({
      todo: ['b'],
      in_progress: ['d', 'a', 'c'],
      done: ['e'],
    });
  });

  it('puts the card at the end when dropped on the column itself', () => {
    expect(moveToColumn(columns, 'a', 'done', 'done').done).toEqual(['e', 'a']);
  });

  it('changes nothing within the same column', () => {
    expect(moveToColumn(columns, 'a', 'todo', 'b')).toBe(columns);
  });
});

describe('applyCardMove', () => {
  it('sets the status of the moved card and the new positions of its column', () => {
    const moved = applyCardMove(tasks, {
      id: 'a',
      status: 'in_progress',
      items: positionsFor(['a', 'd', 'c']),
    });

    expect(boardColumns(moved)).toEqual({ todo: ['b'], in_progress: ['a', 'd', 'c'], done: ['e'] });
    expect(moved.find((item) => item.id === 'b')).toBe(tasks[0]);
  });
});
