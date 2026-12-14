import type { ReactNode } from 'react';
import { openQuickAdd } from '@/lib/quickAdd';

interface EmptyStateProps {
  message: ReactNode;
  /** Offers the usual next step: a button that opens quick add. */
  offerAdd?: boolean;
}

/** A view with nothing in it yet: says so, and offers a next step. */
export function EmptyState({ message, offerAdd = false }: EmptyStateProps) {
  return (
    <div className="flex flex-wrap items-center gap-3 py-4 text-sm">
      <p className="opacity-70">{message}</p>
      {offerAdd && (
        <button
          type="button"
          onClick={openQuickAdd}
          className="rounded-md border border-foreground/20 px-3 py-1.5 hover:bg-foreground/5"
        >
          Add a task
        </button>
      )}
    </div>
  );
}
