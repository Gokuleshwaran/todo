import { formatDuration } from '@/lib/duration';

/** Total time tracked on a task; nothing until some time has been tracked. */
export function TrackedTime({ seconds }: { seconds: number }) {
  if (seconds <= 0) return null;

  return (
    <span className="shrink-0 text-xs opacity-70" title="Time tracked">
      <span className="sr-only">Time tracked: </span>
      {formatDuration(seconds)}
    </span>
  );
}
