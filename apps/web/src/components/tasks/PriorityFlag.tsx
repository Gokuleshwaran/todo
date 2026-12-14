const PRIORITIES: Record<number, { label: string; className: string }> = {
  1: { label: 'Priority 1', className: 'text-danger' },
  2: { label: 'Priority 2', className: 'text-priority-2' },
  3: { label: 'Priority 3', className: 'text-priority-3' },
};

export const PRIORITY_OPTIONS = [
  { value: 1, label: 'P1 – Urgent' },
  { value: 2, label: 'P2 – High' },
  { value: 3, label: 'P3 – Medium' },
  { value: 4, label: 'P4 – None' },
];

/** Coloured flag for P1–P3. Priority 4 means "no priority" and shows nothing. */
export function PriorityFlag({ priority }: { priority: number }) {
  const config = PRIORITIES[priority];
  if (!config) return null;

  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 text-xs font-medium ${config.className}`}
    >
      <svg aria-hidden="true" viewBox="0 0 16 16" className="h-3.5 w-3.5 fill-current">
        <path d="M3 1.5a.75.75 0 0 1 .75.75V3h8.5a.75.75 0 0 1 .6 1.2L11.2 6.5l1.65 2.3a.75.75 0 0 1-.6 1.2h-8.5v4.25a.75.75 0 0 1-1.5 0v-12A.75.75 0 0 1 3 1.5Z" />
      </svg>
      <span>P{priority}</span>
      <span className="sr-only">({config.label})</span>
    </span>
  );
}
