import { useSyncExternalStore } from 'react';
import { getSelectedTaskId, subscribeSelectedTask } from '@/lib/listSelection';

/** Whether this task is the one picked with the keyboard in the lists on screen. */
export function useIsSelectedTask(taskId: string): boolean {
  return useSyncExternalStore(
    subscribeSelectedTask,
    () => getSelectedTaskId() === taskId,
    () => false,
  );
}
