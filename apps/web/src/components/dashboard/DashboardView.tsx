'use client';

import { useState } from 'react';
import { format, parseISO } from 'date-fns';
import { STATS_DEFAULT_PERIOD, STATS_PERIODS, STATS_WEEKS, type StatsPeriod } from '@todo/shared';
import { useLocalToday } from '@/hooks/useLocalToday';
import { useStats } from '@/hooks/useStats';
import { shiftDays } from '@/lib/calendar';
import { isEmptyStats } from '@/lib/stats';
import { CompletedChart } from './CompletedChart';
import { StatTiles } from './StatTiles';
import { TimeByProject } from './TimeByProject';

const day = (date: string, pattern: string) => format(parseISO(date), pattern);

/** The dashboard: streaks, completion rate, completed tasks over time and time per project. */
export function DashboardView() {
  const today = useLocalToday();
  const [days, setDays] = useState<StatsPeriod>(STATS_DEFAULT_PERIOD);
  const stats = useStats(today, days);
  const data = stats.data;

  return (
    <div className="flex max-w-5xl flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
        <div
          role="group"
          aria-label="Period"
          className="flex rounded-md border border-foreground/20"
        >
          {STATS_PERIODS.map((period) => (
            <button
              key={period}
              type="button"
              aria-pressed={period === days}
              onClick={() => setDays(period)}
              className={`px-3 py-1.5 text-sm first:rounded-l-md last:rounded-r-md ${
                period === days ? 'bg-foreground/10 font-medium' : 'hover:bg-foreground/5'
              }`}
            >
              {period} days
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
        <div role="alert" className="flex items-center gap-3 text-sm text-red-600">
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

      {data && !stats.isError && !isEmptyStats(data) && (
        <div
          className={`flex flex-col gap-8 ${stats.isPlaceholderData ? 'opacity-60' : ''}`}
          aria-busy={stats.isPlaceholderData}
        >
          <StatTiles stats={data} />
          <div className="grid gap-8 lg:grid-cols-2">
            <CompletedChart
              title={`Completed per day, last ${data.days} days`}
              unit="Day"
              points={data.completed_per_day.map((item) => ({
                key: item.date,
                tick: day(item.date, 'd MMM'),
                label: day(item.date, 'EEEE d MMMM'),
                count: item.count,
              }))}
            />
            <CompletedChart
              title={`Completed per week, last ${STATS_WEEKS} weeks`}
              unit="Week"
              points={data.completed_per_week.map((item) => ({
                key: item.week_start,
                tick: day(item.week_start, 'd MMM'),
                label: `${day(item.week_start, 'd MMM')} – ${day(shiftDays(item.week_start, 6), 'd MMM')}`,
                count: item.count,
              }))}
            />
          </div>
          <TimeByProject stats={data} />
        </div>
      )}
    </div>
  );
}
