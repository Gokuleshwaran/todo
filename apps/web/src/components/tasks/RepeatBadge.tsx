import { describeRecurrence, type Recurrence } from '@todo/shared';

/** Repeat icon with the rule's summary, shown on rows of repeating tasks. */
export function RepeatBadge({ rule }: { rule: Recurrence | null }) {
  if (!rule) return null;

  return (
    <span className="inline-flex shrink-0 items-center gap-1 text-xs opacity-70">
      <svg
        aria-hidden="true"
        viewBox="0 0 16 16"
        className="h-3.5 w-3.5 fill-none stroke-current"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M2.5 8a5.5 5.5 0 0 1 9.4-3.9L13.5 5.5M13.5 2.5v3h-3M13.5 8a5.5 5.5 0 0 1-9.4 3.9L2.5 10.5M2.5 13.5v-3h3" />
      </svg>
      <span className="sr-only">Repeats: </span>
      <span>{describeRecurrence(rule)}</span>
    </span>
  );
}
