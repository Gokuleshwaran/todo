import { errorMessage } from '@/lib/api';

interface ErrorStateProps {
  /** What could not be loaded, such as "Could not load your tasks." */
  message: string;
  /** The failed request's error; the API's own message is shown when it has one. */
  error?: unknown;
  onRetry: () => void;
}

/** A failed load: what went wrong, and a button to try again. */
export function ErrorState({ message, error, onRetry }: ErrorStateProps) {
  const reason = errorMessage(error);

  return (
    <div role="alert" className="flex flex-wrap items-center gap-3 py-4 text-sm">
      <p className="text-danger">
        {message}
        {reason && <span> {reason}</span>}
      </p>
      <button
        type="button"
        onClick={onRetry}
        className="rounded-md border border-foreground/20 px-3 py-1.5 hover:bg-foreground/5"
      >
        Retry
      </button>
    </div>
  );
}
