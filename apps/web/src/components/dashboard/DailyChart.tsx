'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { format, parseISO } from 'date-fns';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { Stats } from '@todo/shared';
import { formatDuration } from '@/lib/duration';
import { DailyTooltip } from './DailyTooltip';
import { MeasureToggle } from './MeasureToggle';

interface DailyChartProps {
  days: Stats['per_day'];
  today: string;
  /** The daily task goal, drawn as a line in tasks mode. */
  goal: number | null;
}

type DailyMeasure = 'tasks' | 'time';

const MEASURES = [
  { value: 'tasks', label: 'Tasks completed' },
  { value: 'time', label: 'Time tracked' },
] as const;
const AXIS_TICK = { fill: 'var(--chart-axis)', fontSize: 11 };
const MINUTE = 60;
/** The least room a day's bar gets; longer ranges scroll sideways on narrow screens. */
const MIN_DAY_WIDTH = 22;
/** From this many days on the bars get thinner, so a year does not scroll for ever. */
const DENSE_FROM_DAYS = 63;
const DENSE_DAY_WIDTH = 8;

const day = (date: string, pattern: string) => format(parseISO(date), pattern);

/** Each day of the range as a column: tasks completed or time tracked, with a table for screen readers. */
export function DailyChart({ days, today, goal }: DailyChartProps) {
  const headingId = useId();
  const scrollRef = useRef<HTMLDivElement>(null);
  const [measure, setMeasure] = useState<DailyMeasure>('tasks');
  const goalLine = measure === 'tasks' ? goal : null;
  const points = days.map((item) => ({
    key: item.date,
    tick: day(item.date, 'd MMM'),
    label: day(item.date, 'EEEE d MMMM') + (item.date === today ? ' (today)' : ''),
    completed: item.completed,
    seconds: item.tracked_seconds,
    // Time is plotted in minutes, so the axis gets round steps.
    value: measure === 'tasks' ? item.completed : Math.round(item.tracked_seconds / MINUTE),
    current: item.date === today,
  }));
  const lastDate = days.at(-1)?.date;

  // The newest days are on the right; start there when the chart is wider than the screen.
  useEffect(() => {
    const scroller = scrollRef.current;
    if (scroller) scroller.scrollLeft = scroller.scrollWidth;
  }, [days.length, lastDate]);

  return (
    <section aria-labelledby={headingId} className="flex min-w-0 flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 id={headingId} className="text-sm font-semibold">
          Per day
        </h3>
        <MeasureToggle
          label="Show per day"
          options={MEASURES}
          value={measure}
          onChange={setMeasure}
        />
      </div>
      <div
        ref={scrollRef}
        role="group"
        aria-label="Chart per day; scrolls sideways when it does not fit"
        tabIndex={0}
        className="overflow-x-auto"
      >
        <div
          aria-hidden="true"
          className="h-56 w-full"
          style={{
            minWidth:
              points.length * (points.length >= DENSE_FROM_DAYS ? DENSE_DAY_WIDTH : MIN_DAY_WIDTH),
          }}
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={points} margin={{ top: 16, right: 8, bottom: 0, left: 0 }}>
              <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
              <XAxis
                dataKey="tick"
                tick={AXIS_TICK}
                tickLine={false}
                axisLine={{ stroke: 'var(--chart-grid)' }}
                interval="preserveStartEnd"
                minTickGap={16}
              />
              <YAxis
                width={44}
                allowDecimals={false}
                tick={AXIS_TICK}
                tickLine={false}
                axisLine={false}
                domain={[0, (max: number) => Math.max(max, goalLine ?? 0)]}
                tickFormatter={(value: number) =>
                  measure === 'time' ? formatDuration(value * MINUTE) : String(value)
                }
              />
              <Tooltip
                content={<DailyTooltip />}
                cursor={{ fill: 'var(--chart-grid)' }}
                isAnimationActive={false}
              />
              <Bar dataKey="value" radius={[4, 4, 0, 0]} maxBarSize={24} isAnimationActive={false}>
                {points.map((point) => (
                  <Cell
                    key={point.key}
                    fill={point.current ? 'var(--chart-1-strong)' : 'var(--chart-1)'}
                  />
                ))}
              </Bar>
              {goalLine !== null && (
                <ReferenceLine
                  y={goalLine}
                  stroke="var(--chart-axis)"
                  strokeDasharray="5 4"
                  label={{
                    value: `Goal ${goalLine}`,
                    position: 'insideTopRight',
                    fill: 'var(--chart-axis)',
                    fontSize: 11,
                  }}
                />
              )}
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
      <table className="sr-only">
        <caption>Tasks completed and time tracked per day</caption>
        <thead>
          <tr>
            <th scope="col">Day</th>
            <th scope="col">Completed tasks</th>
            <th scope="col">Time tracked</th>
          </tr>
        </thead>
        <tbody>
          {points.map((point) => (
            <tr key={point.key}>
              <th scope="row">{point.label}</th>
              <td>{point.completed}</td>
              <td>{formatDuration(point.seconds)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {goal !== null && measure === 'tasks' && <p className="sr-only">The daily goal is {goal}.</p>}
    </section>
  );
}
