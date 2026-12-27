'use client';

import { useState } from 'react';
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { Stats } from '@todo/shared';
import { formatDuration } from '@/lib/duration';
import { pluralize, projectRows, type ProjectMeasure } from '@/lib/stats';
import { MeasureToggle } from './MeasureToggle';
import { ProjectTooltip } from './ProjectTooltip';

interface ProjectChartProps {
  stats: Stats;
  /** The selected range inside a sentence, such as "the last 7 days". */
  period: string;
}

const MEASURES: { value: ProjectMeasure; label: string }[] = [
  { value: 'time', label: 'Time tracked' },
  { value: 'completed', label: 'Tasks completed' },
];
const ROW_HEIGHT = 36;
const AXIS_TICK = { fill: 'var(--chart-axis)', fontSize: 11 };
const NAME_TICK = { fill: 'var(--foreground)', fontSize: 12 };
/** Room for project names beside the bars: as wide as the longest name needs, within limits. */
const NAME_CHAR_WIDTH = 7;
const NAME_MIN_WIDTH = 72;
const NAME_MAX_CHARS = 22;
const shortName = (name: string) =>
  name.length > NAME_MAX_CHARS ? `${name.slice(0, NAME_MAX_CHARS - 1)}…` : name;

/** Where the time goes: tracked time or completed tasks per project, largest first, with a table. */
export function ProjectChart({ stats, period }: ProjectChartProps) {
  const [measure, setMeasure] = useState<ProjectMeasure>('time');
  const rows = projectRows(stats.per_project, measure);
  const points = rows.map((row) => ({
    ...row,
    key: row.project_id ?? 'none',
    text:
      measure === 'time'
        ? `${formatDuration(row.tracked_seconds)} tracked`
        : `${pluralize(row.completed, 'task')} completed`,
  }));

  const nameWidth = Math.max(
    NAME_MIN_WIDTH,
    ...points.map((point) => shortName(point.name).length * NAME_CHAR_WIDTH + 12),
  );

  return (
    <section aria-labelledby="dashboard-project-heading" className="flex min-w-0 flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 id="dashboard-project-heading" className="text-sm font-semibold">
          Per project
        </h3>
        <MeasureToggle
          label="Show per project"
          options={MEASURES}
          value={measure}
          onChange={setMeasure}
        />
      </div>

      {points.length === 0 ? (
        <p className="text-sm opacity-70">
          {measure === 'time'
            ? `No time was tracked in ${period}. Start a timer on a task to see where your time goes.`
            : `No tasks were completed in ${period}.`}
        </p>
      ) : (
        <>
          <div
            aria-hidden="true"
            className="w-full"
            style={{ height: points.length * ROW_HEIGHT + 32 }}
          >
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={points}
                layout="vertical"
                margin={{ top: 0, right: 16, bottom: 0, left: 0 }}
              >
                <XAxis
                  type="number"
                  dataKey="value"
                  allowDecimals={false}
                  tick={AXIS_TICK}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(value: number) =>
                    measure === 'time' ? formatDuration(value) : String(value)
                  }
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={nameWidth}
                  tickFormatter={shortName}
                  tick={NAME_TICK}
                  tickLine={false}
                  axisLine={{ stroke: 'var(--chart-grid)' }}
                />
                <Tooltip
                  content={<ProjectTooltip />}
                  cursor={{ fill: 'var(--chart-grid)' }}
                  isAnimationActive={false}
                />
                <Bar
                  dataKey="value"
                  radius={[0, 4, 4, 0]}
                  maxBarSize={20}
                  isAnimationActive={false}
                >
                  {points.map((point) => (
                    <Cell key={point.key} fill={point.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">Time tracked and tasks completed per project</caption>
              <thead>
                <tr className="border-b border-foreground/20 text-xs opacity-70">
                  <th scope="col" className="py-1 pr-3 font-medium">
                    Project
                  </th>
                  <th scope="col" className="px-3 py-1 text-right font-medium">
                    Time tracked
                  </th>
                  <th scope="col" className="py-1 pl-3 text-right font-medium">
                    Tasks completed
                  </th>
                </tr>
              </thead>
              <tbody>
                {stats.per_project.map((row) => (
                  <tr key={row.project_id ?? 'none'} className="border-b border-foreground/10">
                    <th scope="row" className="py-1.5 pr-3 font-normal">
                      <span className="flex items-center gap-2">
                        <span
                          aria-hidden="true"
                          className="h-2 w-2 shrink-0 rounded-full"
                          style={{ backgroundColor: row.color }}
                        />
                        <span className="min-w-0 break-words">{row.name}</span>
                      </span>
                    </th>
                    <td className="px-3 py-1.5 text-right tabular-nums">
                      {formatDuration(row.tracked_seconds)}
                    </td>
                    <td className="py-1.5 pl-3 text-right tabular-nums">{row.completed}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
