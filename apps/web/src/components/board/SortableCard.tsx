'use client';

import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import type { ProjectWithCount, Task, TaskStatus } from '@todo/shared';
import { BOARD_STATUSES, STATUS_LABELS } from '@/lib/board';
import { BoardCard } from './BoardCard';

interface SortableCardProps {
  task: Task;
  project: ProjectWithCount | undefined;
  today: string | null;
  onOpen: (task: Task) => void;
  /** Moves the card to the end of another column (the no-drag way). */
  onMoveTo: (task: Task, status: TaskStatus) => void;
}

const moveButtonClass =
  'rounded border border-foreground/20 px-1.5 text-xs leading-5 hover:bg-foreground/5';

/** A draggable card. Focus it and press Space to pick it up, arrows to move, Space to drop. */
export function SortableCard({ task, project, today, onOpen, onMoveTo }: SortableCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: task.id });

  const index = BOARD_STATUSES.indexOf(task.status);
  const previous = BOARD_STATUSES[index - 1];
  const next = BOARD_STATUSES[index + 1];

  return (
    <li
      // The card is its own drag handle, so keys pressed on the buttons inside it do not start a drag.
      ref={(element) => {
        setNodeRef(element);
        setActivatorNodeRef(element);
      }}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={
        'cursor-grab touch-none rounded-md outline-none focus-visible:ring-2 focus-visible:ring-foreground/60 ' +
        (isDragging ? 'opacity-40' : '')
      }
      {...attributes}
      {...listeners}
    >
      <BoardCard
        task={task}
        project={project}
        today={today}
        onOpen={() => onOpen(task)}
        actions={
          <>
            {previous && (
              <button
                type="button"
                className={moveButtonClass}
                aria-label={`Move "${task.title}" to ${STATUS_LABELS[previous]}`}
                title={`Move to ${STATUS_LABELS[previous]}`}
                onClick={() => onMoveTo(task, previous)}
              >
                <span aria-hidden="true">←</span>
              </button>
            )}
            {next && (
              <button
                type="button"
                className={moveButtonClass}
                aria-label={`Move "${task.title}" to ${STATUS_LABELS[next]}`}
                title={`Move to ${STATUS_LABELS[next]}`}
                onClick={() => onMoveTo(task, next)}
              >
                <span aria-hidden="true">→</span>
              </button>
            )}
          </>
        }
      />
    </li>
  );
}
