'use client';

import { useState } from 'react';
import { rangeError, type DateRange } from '@/lib/stats';

interface CustomRangeFieldsProps {
  /** The range in use; the fields start from it. */
  range: DateRange;
  today: string;
  /** Called with each valid range the user picks. */
  onChange: (range: DateRange) => void;
}

const inputClass = 'rounded-md border border-foreground/20 bg-background px-2 py-1.5 text-sm';

/** From and to dates of a custom range. An invalid choice shows why and leaves the range as it was. */
export function CustomRangeFields({ range, today, onChange }: CustomRangeFieldsProps) {
  const [draft, setDraft] = useState(range);
  const error = rangeError(draft.from, draft.to, today);

  const update = (patch: Partial<DateRange>) => {
    const next = { ...draft, ...patch };
    setDraft(next);
    if (rangeError(next.from, next.to, today) === null) onChange(next);
  };

  return (
    <div className="flex flex-col gap-1">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <label htmlFor="dashboard-range-from">From</label>
        <input
          id="dashboard-range-from"
          type="date"
          value={draft.from}
          max={today}
          onChange={(event) => update({ from: event.target.value })}
          aria-invalid={error !== null}
          aria-describedby={error ? 'dashboard-range-error' : undefined}
          className={inputClass}
        />
        <label htmlFor="dashboard-range-to">to</label>
        <input
          id="dashboard-range-to"
          type="date"
          value={draft.to}
          max={today}
          onChange={(event) => update({ to: event.target.value })}
          aria-invalid={error !== null}
          aria-describedby={error ? 'dashboard-range-error' : undefined}
          className={inputClass}
        />
      </div>
      {error && (
        <p id="dashboard-range-error" role="alert" className="text-xs text-danger">
          {error} Still showing the last valid range.
        </p>
      )}
    </div>
  );
}
