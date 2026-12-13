import { format, parseISO } from 'date-fns';
import { overdueLabel } from '@/lib/dates';

interface DueChipProps {
  dueDate: string | null;
  dueTime: string | null;
  /** The user's local day; null until it is known. */
  today: string | null;
  done?: boolean;
}

function dateLabel(dueDate: string, today: string | null): string {
  if (today && dueDate === today) return 'Today';
  const sameYear = today !== null && dueDate.slice(0, 4) === today.slice(0, 4);
  return format(parseISO(dueDate), sameYear ? 'd MMM' : 'd MMM yyyy');
}

/** Due date (and time) of a task. Once the date has passed it is red and reads "Yesterday" or "N days ago". */
export function DueChip({ dueDate, dueTime, today, done = false }: DueChipProps) {
  if (!dueDate) return null;

  // ISO dates compare correctly as strings.
  const overdue = !done && today !== null && dueDate < today;
  const time = dueTime ? ` ${dueTime.slice(0, 5)}` : '';

  return (
    <span
      title={overdue ? `Was due ${format(parseISO(dueDate), 'd MMM yyyy')}` : undefined}
      className={
        'shrink-0 rounded-full border px-2 py-0.5 text-xs ' +
        (overdue ? 'border-red-500/50 font-medium text-red-600' : 'border-foreground/20 opacity-80')
      }
    >
      {overdue && <span className="sr-only">Overdue: </span>}
      {overdue && today ? overdueLabel(dueDate, today) : dateLabel(dueDate, today)}
      {time}
    </span>
  );
}
