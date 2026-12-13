'use client';

import { useState } from 'react';
import { format, parseISO } from 'date-fns';
import { useLocalToday } from '@/hooks/useLocalToday';
import { useProjects } from '@/hooks/useProjects';
import { useReview } from '@/hooks/useReview';
import { shiftDays } from '@/lib/calendar';
import { formatDuration } from '@/lib/duration';
import { groupByProject } from '@/lib/review';
import { ReviewNote } from './ReviewNote';

const navButtonClass =
  'rounded-md border border-foreground/20 px-3 py-1.5 text-sm hover:bg-foreground/5';

/** The daily review: what got done, the time spent, what was left, and a note. */
export function ReviewView() {
  const today = useLocalToday();
  // The day being reviewed; today until the user picks another.
  const [picked, setPicked] = useState<string | null>(null);
  const date = picked ?? today;
  const review = useReview(date);
  const projects = useProjects();

  if (!date) {
    return (
      <p role="status" className="py-4 text-sm opacity-70">
        Loading the review…
      </p>
    );
  }

  const data = review.data;
  const groups = data ? groupByProject(data.completed_tasks, projects.data ?? []) : [];

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <div className="flex flex-col gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">Review</h1>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            className={navButtonClass}
            aria-label="Previous day"
            onClick={() => setPicked(shiftDays(date, -1))}
          >
            <span aria-hidden="true">←</span>
          </button>
          <button type="button" className={navButtonClass} onClick={() => setPicked(null)}>
            Today
          </button>
          <button
            type="button"
            className={navButtonClass}
            aria-label="Next day"
            onClick={() => setPicked(shiftDays(date, 1))}
          >
            <span aria-hidden="true">→</span>
          </button>
          <label htmlFor="review-date" className="sr-only">
            Day to review
          </label>
          <input
            id="review-date"
            type="date"
            value={date}
            onChange={(event) => setPicked(event.target.value || null)}
            className="rounded-md border border-foreground/20 bg-transparent px-3 py-1.5 text-sm"
          />
          <p aria-live="polite" className="text-sm font-medium">
            {format(parseISO(date), 'EEEE d MMMM yyyy')}
            {date === today && <span className="font-normal opacity-70"> · today</span>}
          </p>
        </div>
      </div>

      {review.isPending && (
        <p role="status" className="text-sm opacity-70">
          Loading the review…
        </p>
      )}

      {review.isError && (
        <div role="alert" className="flex items-center gap-3 text-sm text-red-600">
          <span>Could not load the review for this day.</span>
          <button type="button" onClick={() => void review.refetch()} className="underline">
            Try again
          </button>
        </div>
      )}

      {data && (
        <>
          <section aria-labelledby="review-done-heading" className="flex flex-col gap-2">
            <h2 id="review-done-heading" className="text-sm font-semibold">
              Completed{' '}
              <span className="font-normal opacity-60">({data.completed_tasks.length})</span>
            </h2>
            {groups.length === 0 && (
              <p className="text-sm opacity-70">No tasks were completed on this day.</p>
            )}
            {groups.map((group) => (
              <div key={group.projectId ?? 'inbox'} className="flex flex-col gap-1">
                <h3 className="flex items-center gap-2 text-xs font-medium opacity-80">
                  <span
                    aria-hidden="true"
                    className="h-2 w-2 rounded-full bg-foreground/40"
                    style={group.color ? { backgroundColor: group.color } : undefined}
                  />
                  {group.name}
                </h3>
                <ul className="ml-4 list-disc pl-4 text-sm">
                  {group.tasks.map((task) => (
                    <li key={task.id} className="break-words">
                      {task.title}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </section>

          <section aria-labelledby="review-time-heading" className="flex flex-col gap-2">
            <h2 id="review-time-heading" className="text-sm font-semibold">
              Time tracked{' '}
              <span className="font-normal opacity-60">({formatDuration(data.total_seconds)})</span>
            </h2>
            {data.time_by_task.length === 0 ? (
              <p className="text-sm opacity-70">No time was tracked on this day.</p>
            ) : (
              <ul className="text-sm">
                {data.time_by_task.map((item) => (
                  <li
                    key={item.task_id}
                    className="flex items-baseline justify-between gap-3 border-b border-foreground/10 py-1"
                  >
                    <span className="min-w-0 break-words">{item.title}</span>
                    <span className="shrink-0 tabular-nums opacity-80">
                      {formatDuration(item.seconds)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section aria-labelledby="review-left-heading" className="flex flex-col gap-2">
            <h2 id="review-left-heading" className="text-sm font-semibold">
              Planned in My Day, not finished{' '}
              <span className="font-normal opacity-60">
                ({data.unfinished_my_day_tasks.length})
              </span>
            </h2>
            {data.unfinished_my_day_tasks.length === 0 ? (
              <p className="text-sm opacity-70">Nothing was left over from My Day.</p>
            ) : (
              <ul className="ml-4 list-disc pl-4 text-sm">
                {data.unfinished_my_day_tasks.map((task) => (
                  <li key={task.id} className="break-words">
                    {task.title}
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Keyed by day: each day has its own note and its own save state. */}
          <ReviewNote key={date} date={date} initialNote={data.note} />
        </>
      )}
    </div>
  );
}
