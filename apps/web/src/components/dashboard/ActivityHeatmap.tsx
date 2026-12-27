'use client';

import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { format, parseISO } from 'date-fns';
import { STATS_HEATMAP_DAYS, type Stats } from '@todo/shared';
import { WEEKDAY_HEADINGS } from '@/lib/calendar';
import { HEAT_LEVELS, heatLevel, heatmapWeeks, pluralize } from '@/lib/stats';

interface ActivityHeatmapProps {
  days: Stats['heatmap'];
  today: string;
}

/** Arrow keys: a column is a week, so left and right move by seven days. */
const KEY_STEPS: Record<string, number> = {
  ArrowUp: -1,
  ArrowDown: 1,
  ArrowLeft: -7,
  ArrowRight: 7,
};
const LEVELS = Array.from({ length: HEAT_LEVELS + 1 }, (_, level) => level);
const cellClass = 'h-3.5 w-3.5 shrink-0 rounded-[3px]';

const describe = (date: string, completed: number, today: string) =>
  `${format(parseISO(date), 'EEEE d MMMM')}${date === today ? ' (today)' : ''}: ` +
  `${pluralize(completed, 'task')} completed`;

/** One square per day: the darker (in dark theme, the brighter) the square, the more tasks were completed. */
export function ActivityHeatmap({ days, today }: ActivityHeatmapProps) {
  const headingId = useId();
  const scrollRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState<string | null>(null);
  const weeks = heatmapWeeks(days);
  const max = days.reduce((most, item) => Math.max(most, item.completed), 0);
  const total = days.reduce((sum, item) => sum + item.completed, 0);
  const activeDays = days.filter((item) => item.completed > 0).length;
  const shown = days.find((item) => item.date === active);
  // One square takes part in the tab order; the arrow keys move from there.
  const tabStop = active ?? days.at(-1)?.date ?? null;

  // The newest weeks are on the right; start there when the grid is wider than the screen.
  useEffect(() => {
    const scroller = scrollRef.current;
    if (scroller) scroller.scrollLeft = scroller.scrollWidth;
  }, [days.length]);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = KEY_STEPS[event.key];
    if (step === undefined || tabStop === null) return;
    event.preventDefault();
    const index = days.findIndex((item) => item.date === tabStop);
    const next = days[Math.min(days.length - 1, Math.max(0, index + step))];
    if (!next) return;
    setActive(next.date);
    scrollRef.current?.querySelector<HTMLElement>(`[data-date="${next.date}"]`)?.focus();
  };

  return (
    <section aria-labelledby={headingId} className="flex min-w-0 flex-col gap-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h3 id={headingId} className="text-sm font-semibold">
          Activity, last {STATS_HEATMAP_DAYS / 7} weeks
        </h3>
        <p className="text-xs opacity-70">
          {pluralize(total, 'task')} completed on {pluralize(activeDays, 'day')}
        </p>
      </div>

      <div ref={scrollRef} className="overflow-x-auto pb-1">
        <div className="flex w-max gap-2">
          <div aria-hidden="true" className="flex flex-col gap-[3px] pt-5 text-[10px] opacity-70">
            {WEEKDAY_HEADINGS.map((name, row) => (
              <span key={name} className="flex h-3.5 items-center">
                {row % 2 === 0 ? name : ''}
              </span>
            ))}
          </div>
          <div
            role="grid"
            aria-labelledby={headingId}
            onKeyDown={onKeyDown}
            onMouseLeave={() => setActive(null)}
            className="flex gap-[3px]"
          >
            {weeks.map((week, column) => {
              const first = week.find((cell) => cell !== null);
              const before = weeks[column - 1]?.find((cell) => cell !== null);
              const newMonth =
                first && before && first.date.slice(0, 7) !== before.date.slice(0, 7);
              return (
                <div key={first?.date ?? column} role="row" className="flex flex-col gap-[3px]">
                  <span
                    aria-hidden="true"
                    className="h-4 w-3.5 text-[10px] whitespace-nowrap opacity-70"
                  >
                    {newMonth && first ? format(parseISO(first.date), 'MMM') : ''}
                  </span>
                  {week.map((cell, row) =>
                    cell === null ? (
                      <span key={row} role="presentation" className={cellClass} />
                    ) : (
                      <div
                        key={cell.date}
                        role="gridcell"
                        data-date={cell.date}
                        tabIndex={cell.date === tabStop ? 0 : -1}
                        aria-label={describe(cell.date, cell.completed, today)}
                        title={describe(cell.date, cell.completed, today)}
                        onMouseEnter={() => setActive(cell.date)}
                        onFocus={() => setActive(cell.date)}
                        onClick={() => setActive(cell.date)}
                        className={`${cellClass} ${
                          cell.date === today
                            ? 'ring-1 ring-foreground ring-offset-1 ring-offset-background'
                            : ''
                        }`}
                        style={{ backgroundColor: `var(--heat-${heatLevel(cell.completed, max)})` }}
                      />
                    ),
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-xs">
        <p className="opacity-80" aria-hidden="true">
          {shown
            ? describe(shown.date, shown.completed, today)
            : 'Point at a day, or use the arrow keys, to see its count.'}
        </p>
        <p className="flex items-center gap-1 opacity-80">
          <span>Less</span>
          {LEVELS.map((level) => (
            <span
              key={level}
              aria-hidden="true"
              className={cellClass}
              style={{ backgroundColor: `var(--heat-${level})` }}
            />
          ))}
          <span>More</span>
        </p>
      </div>
    </section>
  );
}
