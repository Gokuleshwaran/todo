import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { Task } from '@todo/shared';
import { apiFetch } from '@/lib/api';
import { applyCardMove, type CardMove } from '@/lib/board';
import {
  changeLists,
  refreshTaskData,
  restoreLists,
  taskKeys,
  type ListSnapshot,
} from './useTasks';

export interface MoveCardInput extends CardMove {
  /** True when the card changed column. */
  statusChanged: boolean;
  /** The user's local date, needed when the card lands in Done. */
  today: string;
}

interface MoveCardCallbacks {
  onSuccess?: () => void;
  onError?: () => void;
}

/**
 * Saves a card move on the board. The board shows the result before this
 * function returns (so a dropped card never jumps back for a moment) and is
 * restored if the save fails.
 */
export function useMoveCard() {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: async ({ move }: { move: MoveCardInput; snapshot: ListSnapshot }) => {
      if (move.statusChanged) {
        await apiFetch<Task>(`/tasks/${move.id}`, {
          method: 'PATCH',
          body: { status: move.status, today: move.today },
        });
      }
      await apiFetch('/tasks/reorder', { method: 'PATCH', body: { items: move.items } });
    },
    onError: (_error, { snapshot }) => restoreLists(queryClient, snapshot),
    onSettled: () => refreshTaskData(queryClient),
  });

  return (move: MoveCardInput, callbacks: MoveCardCallbacks = {}) => {
    void queryClient.cancelQueries({ queryKey: taskKeys.all });
    const snapshot = changeLists(queryClient, (tasks, key) =>
      key[2] === 'board' ? applyCardMove(tasks, move) : tasks,
    );
    mutation.mutate({ move, snapshot }, callbacks);
  };
}
