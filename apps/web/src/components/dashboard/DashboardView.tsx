'use client';

import { useState } from 'react';
import { format, parseISO } from 'date-fns';
import { STATS_WEEKS } from '@todo/shared';
import { useLocalToday } from '@/hooks/useLocalToday';
import { useStats } from '@/hooks/useStats';
import { shiftDays } from '@/lib/calendar';
import {
  isEmptyStats,
  rangeDates,
  STATS_RANGE_LABELS,
  STATS_RANGE_PHRASES,
  STATS_RANGES,
  type StatsRange,
} from '@/lib/stats';
import { CompletedChart } from './CompletedChart';
import { StatTiles } from './StatTiles';
import { TimeByProject } from './TimeByProject';

const day = (date: string, pattern: string) => format(parseISO(date), pattern);

/** The dashboard: headline numbers, completed tasks over time and time per project. */
export function DashboardView() {
  const today = useLocalToday();
  const [range, setRange] = useState<StatsRange>('7d');
  const dates = today ? rangeDates(range, today) : null;
  const stats = useStats(dates?.from ?? null, dates?.to ?? null, today);
  const data = stats.data;
  const period = STATS_RANGE_PHRASES[range];

  return (
    <div className="flex max-w-5xl flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
        <div
          role="group"
          aria-label="Range"
          className="flex rounded-md border border-foreground/20"
        >
          {STATS_RANGES.map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={option === range}
              onClick={() => setRange(option)}
              className={`px-3 py-1.5 text-sm first:rounded-l-md last:rounded-r-md ${
                option === range ? 'bg-foreground/10 font-medium' : 'hover:bg-foreground/5'
              }`}
            >
              {STATS_RANGE_LABELS[option]}
            </button>
          ))}
        </div>
      </div>

      {(!today || stats.isPending) && (
        <p role="status" className="text-sm opacity-70">
          Loading your stats…
        </p>
      )}

      {stats.isError && (
        <div role="alert" className="flex items-center gap-3 text-sm text-danger">
          <span>Could not load your stats.</span>
          <button type="button" onClick={() => void stats.refetch()} className="underline">
            Try again
          </button>
        </div>
      )}

      {data && !stats.isError && isEmptyStats(data) && (
        <p className="text-sm opacity-70">
          Nothing to show yet. Complete a task or track some time and your stats will appear here.
        </p>
      )}

      {data && today && !stats.isError && !isEmptyStats(data) && (
        <div
          className={`flex flex-col gap-8 ${stats.isPlaceholderData ? 'opacity-60' : ''}`}
          aria-busy={stats.isPlaceholderData}
        >
          <StatTiles stats={data} period={period} />
          <div className="grid gap-8 lg:grid-cols-2">
            <CompletedChart
              title={`Completed per day, ${period}`}
              unit="Day"
              points={data.per_day.map((item) => ({
                key: item.date,
                tick: day(item.date, 'd MMM'),
                label: day(item.date, 'EEEE d MMMM') + (item.date === today ? ' (today)' : ''),
                count: item.completed,
                current: item.date === today,
              }))}
            />
            <CompletedChart
              title={`Completed per week, last ${STATS_WEEKS} weeks`}
              unit="Week"
              points={data.per_week.map((item, index) => ({
                key: item.week_start,
                tick: day(item.week_start, 'd MMM'),
                label:
                  `${day(item.week_start, 'd MMM')} – ${day(shiftDays(item.week_start, 6), 'd MMM')}` +
                  (index === data.per_week.length - 1 ? ' (this week)' : ''),
                count: item.completed,
                current: index === data.per_week.length - 1,
              }))}
            />
          </div>
          <TimeByProject stats={data} period={period} />
        </div>
      )}
    </div>
  );
}
