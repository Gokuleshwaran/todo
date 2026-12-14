'use client';

import { useState } from 'react';
import { format, parseISO } from 'date-fns';
import { useLocalToday } from '@/hooks/useLocalToday';
import { useSaveSettings, useSettings } from '@/hooks/useSettings';
import { useStats } from '@/hooks/useStats';
import { errorMessage } from '@/lib/api';
import {
  isEmptyStats,
  isQuietPeriod,
  rangeDates,
  STATS_RANGE_LABELS,
  STATS_RANGE_PHRASES,
  STATS_RANGES,
  type StatsRange,
} from '@/lib/stats';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { LoadingState } from '@/components/ui/LoadingState';
import { useToast } from '@/components/ui/ToastProvider';
import { CompletedChart } from './CompletedChart';
import { DashboardSection } from './DashboardSection';
import { GoalDialog } from './GoalDialog';
import { NowStrip } from './NowStrip';
import { PeriodTiles } from './PeriodTiles';
import { ProjectChart } from './ProjectChart';

const day = (date: string, pattern: string) => format(parseISO(date), pattern);

/** The dashboard: how today is going, the selected period, and where the time went. */
export function DashboardView() {
  const today = useLocalToday();
  const [range, setRange] = useState<StatsRange>('7d');
  const dates = today ? rangeDates(range, today) : null;
  const stats = useStats(dates?.from ?? null, dates?.to ?? null, today);
  const data = stats.data;
  const period = STATS_RANGE_PHRASES[range];
  const settings = useSettings();
  const saveSettings = useSaveSettings();
  const toast = useToast();
  const [editingGoal, setEditingGoal] = useState(false);
  const goal = settings.data?.daily_task_goal ?? null;

  const saveGoal = (next: number | null) =>
    saveSettings.mutate(
      { daily_task_goal: next },
      {
        onError: (error) =>
          toast({ message: errorMessage(error) ?? 'Could not save your goal.', tone: 'error' }),
      },
    );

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
        <LoadingState label="Loading your stats…" shape="dashboard" />
      )}

      {stats.isError && (
        <ErrorState
          message="Could not load your stats."
          error={stats.error}
          onRetry={() => void stats.refetch()}
        />
      )}

      {data && !stats.isError && isEmptyStats(data) && (
        <EmptyState
          message="Nothing to show yet. Add a task, complete it or track some time, and your stats appear here."
          offerAdd
        />
      )}

      {data && today && !stats.isError && !isEmptyStats(data) && (
        <div
          className={`flex flex-col gap-10 ${stats.isPlaceholderData ? 'opacity-60' : ''}`}
          aria-busy={stats.isPlaceholderData}
        >
          <DashboardSection title="Right now" note="Today, whatever range is selected">
            <NowStrip
              summary={data.summary}
              goal={goal}
              goalStatus={settings.isPending ? 'loading' : settings.isError ? 'error' : 'ready'}
              onEditGoal={() => setEditingGoal(true)}
              onRetryGoal={() => void settings.refetch()}
            />
          </DashboardSection>

          <DashboardSection title="In this period" note={STATS_RANGE_LABELS[range]}>
            <PeriodTiles stats={data} />
            {isQuietPeriod(data) ? (
              <p className="rounded-lg border border-dashed border-foreground/20 p-4 text-sm opacity-80">
                Nothing was completed, due or tracked in {period}. Pick another range to look
                further back.
              </p>
            ) : (
              <CompletedChart
                title="Completed per day"
                unit="Day"
                points={data.per_day.map((item) => ({
                  key: item.date,
                  tick: day(item.date, 'd MMM'),
                  label: day(item.date, 'EEEE d MMMM') + (item.date === today ? ' (today)' : ''),
                  count: item.completed,
                  current: item.date === today,
                }))}
              />
            )}
          </DashboardSection>

          {!isQuietPeriod(data) && (
            <DashboardSection title="Where the time went" note={STATS_RANGE_LABELS[range]}>
              <ProjectChart stats={data} period={period} />
            </DashboardSection>
          )}
        </div>
      )}

      {editingGoal && (
        <GoalDialog goal={goal} onSave={saveGoal} onClose={() => setEditingGoal(false)} />
      )}
    </div>
  );
}
