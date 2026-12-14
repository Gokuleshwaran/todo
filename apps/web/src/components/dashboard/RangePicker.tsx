'use client';

import {
  describeRange,
  shiftRange,
  STATS_RANGE_LABELS,
  STATS_RANGE_SHORT_LABELS,
  STATS_RANGES,
  type DateRange,
  type RangeChoice,
} from '@/lib/stats';
import { CustomRangeFields } from './CustomRangeFields';

interface RangePickerProps {
  /** A preset, or "custom" for hand-picked dates. */
  choice: RangeChoice;
  /** The dates in use; null until today's date is known. */
  range: DateRange | null;
  today: string | null;
  onPreset: (preset: Exclude<RangeChoice, 'custom'>) => void;
  onCustom: (range: DateRange) => void;
}

const CHOICES: readonly RangeChoice[] = [...STATS_RANGES, 'custom'];
const stepClass =
  'rounded-md border border-foreground/20 px-2.5 py-1.5 text-sm hover:bg-foreground/5 disabled:opacity-40 disabled:hover:bg-transparent';

/** Chooses the dashboard's range: a preset, hand-picked dates, or a step back or forward. */
export function RangePicker({ choice, range, today, onPreset, onCustom }: RangePickerProps) {
  const ready = range !== null && today !== null;

  return (
    <div className="flex flex-col gap-2 sm:items-end">
      <div role="group" aria-label="Range" className="flex rounded-md border border-foreground/20">
        {CHOICES.map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={option === choice}
            aria-label={STATS_RANGE_LABELS[option]}
            disabled={!ready}
            onClick={() => (option === 'custom' ? range && onCustom(range) : onPreset(option))}
            className={`flex-1 px-3 py-1.5 text-sm whitespace-nowrap first:rounded-l-md last:rounded-r-md ${
              option === choice ? 'bg-foreground/10 font-medium' : 'hover:bg-foreground/5'
            }`}
          >
            {STATS_RANGE_SHORT_LABELS[option]}
          </button>
        ))}
      </div>

      {ready && (
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label="Previous period"
            onClick={() => onCustom(shiftRange(range, -1, today))}
            className={stepClass}
          >
            <span aria-hidden="true">←</span>
          </button>
          <p
            aria-live="polite"
            className="min-w-0 flex-1 text-center text-sm tabular-nums sm:flex-none"
          >
            {describeRange(range.from, range.to)}
          </p>
          <button
            type="button"
            aria-label="Next period"
            disabled={range.to >= today}
            onClick={() => onCustom(shiftRange(range, 1, today))}
            className={stepClass}
          >
            <span aria-hidden="true">→</span>
          </button>
        </div>
      )}

      {ready && choice === 'custom' && (
        <CustomRangeFields
          // Stepping back or forward changes the range from outside: start the fields afresh.
          key={`${range.from}:${range.to}`}
          range={range}
          today={today}
          onChange={onCustom}
        />
      )}
    </div>
  );
}
