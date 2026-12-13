'use client';

import { useRef } from 'react';

interface TaskRowMenuProps {
  taskTitle: string;
  disabled?: boolean;
  onEdit: () => void;
  onDelete: () => void;
  /** When given, the menu offers to add the task to My Day or take it out. */
  myDay?: { planned: boolean; onToggle: () => void };
  /** When given, the menu offers to start a focus (Pomodoro) session. */
  onFocus?: () => void;
}

const itemClass = 'block w-full px-3 py-1.5 text-left text-sm hover:bg-foreground/5';

/** The "more actions" menu of a task row, built on <details> so it works with the keyboard. */
export function TaskRowMenu({
  taskTitle,
  disabled = false,
  onEdit,
  onDelete,
  myDay,
  onFocus,
}: TaskRowMenuProps) {
  const detailsRef = useRef<HTMLDetailsElement>(null);

  function run(action: () => void) {
    if (detailsRef.current) detailsRef.current.open = false;
    action();
  }

  if (disabled) return <span className="w-6 shrink-0" />;

  return (
    <details ref={detailsRef} className="relative shrink-0">
      <summary
        aria-label={`Actions for "${taskTitle}"`}
        className="flex h-6 w-6 cursor-pointer list-none items-center justify-center rounded hover:bg-foreground/10 [&::-webkit-details-marker]:hidden"
      >
        <span aria-hidden="true">⋯</span>
      </summary>
      <div className="absolute right-0 z-10 mt-1 w-48 rounded-md border border-foreground/20 bg-background py-1 shadow-lg">
        <button type="button" className={itemClass} onClick={() => run(onEdit)}>
          Edit
        </button>
        {onFocus && (
          <button type="button" className={itemClass} onClick={() => run(onFocus)}>
            Focus
          </button>
        )}
        {myDay && (
          <button type="button" className={itemClass} onClick={() => run(myDay.onToggle)}>
            {myDay.planned ? 'Remove from My Day' : 'Add to My Day'}
          </button>
        )}
        <button type="button" className={`${itemClass} text-red-600`} onClick={() => run(onDelete)}>
          Delete
        </button>
      </div>
    </details>
  );
}
