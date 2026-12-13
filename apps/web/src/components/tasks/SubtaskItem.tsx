'use client';

import { useState } from 'react';
import { TASK_TITLE_MAX_LENGTH, type Subtask } from '@todo/shared';

interface SubtaskItemProps {
  subtask: Subtask;
  /** False while the subtask is still being saved or the local date is unknown. */
  canToggle: boolean;
  canMoveUp: boolean;
  canMoveDown: boolean;
  onToggle: () => void;
  onRename: (title: string) => void;
  onMove: (direction: -1 | 1) => void;
  onDelete: () => void;
}

const iconButton =
  'flex h-6 w-6 shrink-0 items-center justify-center rounded hover:bg-foreground/10 ' +
  'disabled:opacity-30 disabled:hover:bg-transparent';

/** One step of a task: tick it off, rename it, move it up or down, or delete it. */
export function SubtaskItem({
  subtask,
  canToggle,
  canMoveUp,
  canMoveDown,
  onToggle,
  onRename,
  onMove,
  onDelete,
}: SubtaskItemProps) {
  const [title, setTitle] = useState(subtask.title);
  const done = subtask.status === 'done';

  function saveTitle() {
    const trimmed = title.trim();
    if (!trimmed) {
      setTitle(subtask.title);
      return;
    }
    if (trimmed !== subtask.title) onRename(trimmed);
  }

  return (
    <li className="flex items-center gap-2">
      <input
        type="checkbox"
        checked={done}
        disabled={!canToggle}
        onChange={onToggle}
        aria-label={
          done ? `Reopen subtask "${subtask.title}"` : `Complete subtask "${subtask.title}"`
        }
        className="h-4 w-4 shrink-0"
      />
      <input
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        onBlur={saveTitle}
        onKeyDown={(event) => {
          // Enter saves this step instead of submitting the whole task form.
          if (event.key === 'Enter') {
            event.preventDefault();
            saveTitle();
          }
        }}
        maxLength={TASK_TITLE_MAX_LENGTH}
        aria-label={`Title of subtask "${subtask.title}"`}
        className={
          'min-w-0 flex-1 rounded-md border border-transparent bg-transparent px-2 py-1 text-sm ' +
          'outline-none hover:border-foreground/20 focus:border-foreground/60 ' +
          (done ? 'line-through opacity-60' : '')
        }
      />
      <button
        type="button"
        className={iconButton}
        disabled={!canMoveUp}
        onClick={() => onMove(-1)}
        aria-label={`Move "${subtask.title}" up`}
      >
        <span aria-hidden="true">↑</span>
      </button>
      <button
        type="button"
        className={iconButton}
        disabled={!canMoveDown}
        onClick={() => onMove(1)}
        aria-label={`Move "${subtask.title}" down`}
      >
        <span aria-hidden="true">↓</span>
      </button>
      <button
        type="button"
        className={`${iconButton} text-red-600`}
        onClick={onDelete}
        aria-label={`Delete subtask "${subtask.title}"`}
      >
        <span aria-hidden="true">×</span>
      </button>
    </li>
  );
}
