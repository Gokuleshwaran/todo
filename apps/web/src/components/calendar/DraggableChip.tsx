'use client';

import { useDraggable } from '@dnd-kit/core';
import type { Task } from '@todo/shared';
import { isOptimistic } from '@/hooks/useTasks';
import { TaskChip } from './TaskChip';

interface DraggableChipProps {
  task: Task;
  color: string;
  onOpen: () => void;
  showTime?: boolean;
  overdue?: boolean;
}

/** A calendar task that can be dragged to another day. Completed tasks stay where they are. */
export function DraggableChip({ task, color, onOpen, showTime, overdue }: DraggableChipProps) {
  const locked = task.status === 'done' || isOptimistic(task);
  const { listeners, setNodeRef, isDragging } = useDraggable({ id: task.id, disabled: locked });

  return (
    <div
      ref={setNodeRef}
      {...listeners}
      className={'touch-none ' + (locked ? '' : 'cursor-grab ') + (isDragging ? 'opacity-40' : '')}
    >
      <TaskChip task={task} color={color} onOpen={onOpen} showTime={showTime} overdue={overdue} />
    </div>
  );
}
