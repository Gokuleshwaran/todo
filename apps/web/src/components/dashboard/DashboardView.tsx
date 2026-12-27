'use client';

import { useState } from 'react';
import { useLocalToday } from '@/hooks/useLocalToday';
import { useSaveSettings, useSettings } from '@/hooks/useSettings';
import { useStats } from '@/hooks/useStats';
import { errorMessage } from '@/lib/api';
import {
  describeRange,
  isEmptyStats,
  isQuietPeriod,
  rangeDates,
  STATS_RANGE_PHRASES,
  type DateRange,
  type RangeChoice,
} from '@/lib/stats';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { LoadingState } from '@/components/ui/LoadingState';
import { useToast } from '@/components/ui/ToastProvider';
import { ActivityHeatmap } from './ActivityHeatmap';
import { DailyChart } from './DailyChart';
import { DashboardSection } from './DashboardSection';
import { GoalDialog } from './GoalDialog';
import { NowStrip } from './NowStrip';
import { PatternsCharts } from './PatternsCharts';
import { PeriodTiles } from './PeriodTiles';
import { ProjectChart } from './ProjectChart';
import { RangePicker } from './RangePicker';

/** The dashboard: how today is going, the selected period, and where the time went. */
export function DashboardView() {
  const today = useLocalToday();
  const [choice, setChoice] = useState<RangeChoice>('7d');
  const [custom, setCustom] = useState<DateRange | null>(null);
  const dates = choice === 'custom' ? custom : today ? rangeDates(choice, today) : null;
  const stats = useStats(dates?.from ?? null, dates?.to ?? null, today);
  const data = stats.data;
  const period = STATS_RANGE_PHRASES[choice];
  const covers = dates ? describeRange(dates.from, dates.to) : undefined;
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
      <div className="flex flex-wrap items-start justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
        <RangePicker
          choice={choice}
          range={dates}
          today={today}
          onPreset={setChoice}
          onCustom={(range) => {
            setCustom(range);
            setChoice('custom');
          }}
        />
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

          <DashboardSection title="In this period" note={covers}>
            <PeriodTiles stats={data} />
            {isQuietPeriod(data) ? (
              <p className="rounded-lg border border-dashed border-foreground/20 p-4 text-sm opacity-80">
                Nothing was completed, due or tracked in {period}. Pick another range to look
                further back.
              </p>
            ) : (
              <DailyChart days={data.per_day} today={today} goal={goal} />
            )}
          </DashboardSection>

          <DashboardSection title="Habits" note="Your recent history, whatever range is selected">
            <ActivityHeatmap days={data.heatmap} today={today} />
            <PatternsCharts patterns={data.patterns} />
          </DashboardSection>

          {!isQuietPeriod(data) && (
            <DashboardSection title="Where the time went" note={covers}>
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
