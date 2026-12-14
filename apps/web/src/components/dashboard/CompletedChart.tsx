'use client';

import { useId } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CompletedTooltip } from './CompletedTooltip';

export interface CompletedPoint {
  /** Stable key of the bar, a date. */
  key: string;
  /** Short text under the bar. */
  tick: string;
  /** Full text for the tooltip and the table. */
  label: string;
  count: number;
  /** Today, or the current week: drawn in a stronger step of the series colour. */
  current?: boolean;
}

interface CompletedChartProps {
  title: string;
  /** Heading of the first table column, such as "Day". */
  unit: string;
  points: CompletedPoint[];
}

const AXIS_TICK = { fill: 'var(--chart-axis)', fontSize: 11 };

/** Completed tasks as columns over time, with the same numbers as a table for screen readers. */
export function CompletedChart({ title, unit, points }: CompletedChartProps) {
  const headingId = useId();

  return (
    <section aria-labelledby={headingId} className="flex min-w-0 flex-col gap-3">
      <h2 id={headingId} className="text-sm font-semibold">
        {title}
      </h2>
      <div aria-hidden="true" className="h-56 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={points} margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
            <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
            <XAxis
              dataKey="tick"
              tick={AXIS_TICK}
              tickLine={false}
              axisLine={{ stroke: 'var(--chart-grid)' }}
              interval="preserveStartEnd"
              minTickGap={16}
            />
            <YAxis allowDecimals={false} tick={AXIS_TICK} tickLine={false} axisLine={false} />
            <Tooltip
              content={<CompletedTooltip />}
              cursor={{ fill: 'var(--chart-grid)' }}
              isAnimationActive={false}
            />
            <Bar dataKey="count" radius={[4, 4, 0, 0]} maxBarSize={24} isAnimationActive={false}>
              {points.map((point) => (
                <Cell
                  key={point.key}
                  fill={point.current ? 'var(--chart-1-strong)' : 'var(--chart-1)'}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <table className="sr-only">
        <caption>{title}</caption>
        <thead>
          <tr>
            <th scope="col">{unit}</th>
            <th scope="col">Completed tasks</th>
          </tr>
        </thead>
        <tbody>
          {points.map((point) => (
            <tr key={point.key}>
              <th scope="row">{point.label}</th>
              <td>{point.count}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
