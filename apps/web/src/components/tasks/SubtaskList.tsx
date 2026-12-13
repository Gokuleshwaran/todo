'use client';

import { useState } from 'react';
import { TASK_TITLE_MAX_LENGTH, type Subtask } from '@todo/shared';
import { useToast } from '@/components/ui/ToastProvider';
import { useLocalToday } from '@/hooks/useLocalToday';
import { useSubtasks } from '@/hooks/useSubtasks';
import { isOptimistic } from '@/hooks/useTasks';
import { positionForMove } from '@/lib/reorder';
import { SubtaskItem } from './SubtaskItem';

interface SubtaskListProps {
  parentId: string;
  subtasks: Subtask[];
}

/**
 * The steps of a task inside its detail dialog. Changes here save on their
 * own, straight away; they do not wait for the dialog's Save button.
 */
export function SubtaskList({ parentId, subtasks }: SubtaskListProps) {
  const today = useLocalToday();
  const { add, update, setDone, remove } = useSubtasks(parentId);
  const toast = useToast();
  const [title, setTitle] = useState('');

  const failed = (message: string) => () => toast({ tone: 'error', message });
  const done = subtasks.filter((subtask) => subtask.status === 'done').length;

  function addSubtask() {
    const trimmed = title.trim();
    if (!trimmed) return;
    setTitle('');
    add.mutate(trimmed, {
      onError: () => {
        setTitle((current) => current || trimmed);
        toast({ tone: 'error', message: 'Could not add the subtask.' });
      },
    });
  }

  function move(index: number, direction: -1 | 1) {
    const subtask = subtasks[index];
    const position = positionForMove(
      subtasks.map((item) => item.position),
      index,
      direction,
    );
    if (!subtask || position === null) return;
    update.mutate(
      { id: subtask.id, patch: { position } },
      { onError: failed('Could not reorder the subtasks.') },
    );
  }

  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="text-sm font-medium">
        Subtasks
        {subtasks.length > 0 && (
          <span className="font-normal opacity-60">
            {' '}
            {done}/{subtasks.length}
          </span>
        )}
      </legend>

      {subtasks.length > 0 && (
        <ul className="flex flex-col gap-1">
          {subtasks.map((subtask, index) => {
            const saved = !isOptimistic(subtask);
            return (
              <SubtaskItem
                key={subtask.id}
                subtask={subtask}
                canToggle={saved && today !== null}
                canMoveUp={saved && index > 0}
                canMoveDown={saved && index < subtasks.length - 1}
                onToggle={() => {
                  if (!today) return;
                  setDone.mutate(
                    { id: subtask.id, completed: subtask.status !== 'done', today },
                    { onError: failed('Could not update the subtask.') },
                  );
                }}
                onRename={(next) =>
                  update.mutate(
                    { id: subtask.id, patch: { title: next } },
                    { onError: failed('Could not rename the subtask.') },
                  )
                }
                onMove={(direction) => move(index, direction)}
                onDelete={() => {
                  if (saved) {
                    remove.mutate(subtask.id, { onError: failed('Could not delete the subtask.') });
                  }
                }}
              />
            );
          })}
        </ul>
      )}

      <div className="flex gap-2">
        <label htmlFor="new-subtask" className="sr-only">
          New subtask
        </label>
        <input
          id="new-subtask"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          onKeyDown={(event) => {
            // Enter adds the step instead of saving the whole task form.
            if (event.key === 'Enter') {
              event.preventDefault();
              addSubtask();
            }
          }}
          maxLength={TASK_TITLE_MAX_LENGTH}
          placeholder="Add a subtask"
          autoComplete="off"
          className="min-w-0 flex-1 rounded-md border border-foreground/20 bg-transparent px-3 py-1.5 text-sm outline-none focus:border-foreground/60"
        />
        <button
          type="button"
          onClick={addSubtask}
          className="rounded-md border border-foreground/20 px-3 py-1.5 text-sm"
        >
          Add
        </button>
      </div>
    </fieldset>
  );
}
