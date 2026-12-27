'use client';

import { useId } from 'react';
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { PatternTooltip } from './PatternTooltip';

export interface PatternPoint {
  key: string;
  /** Short text under the bar; empty leaves the bar unlabelled. */
  tick: string;
  /** Full text for the tooltip and the table. */
  label: string;
  count: number;
  /** The busiest one: drawn in a stronger step of the series colour. */
  top: boolean;
}

interface PatternChartProps {
  title: string;
  /** The finding in words, such as "Most on Mondays". */
  finding: string;
  /** Heading of the first table column, such as "Weekday". */
  unit: string;
  points: PatternPoint[];
}

const AXIS_TICK = { fill: 'var(--chart-axis)', fontSize: 11 };

/** A small column chart of when tasks get completed, with its finding in words and a table. */
export function PatternChart({ title, finding, unit, points }: PatternChartProps) {
  const headingId = useId();
  const labelled = points.filter((point) => point.tick !== '').map((point) => point.key);

  return (
    <section aria-labelledby={headingId} className="flex min-w-0 flex-col gap-2">
      <h3 id={headingId} className="text-sm font-semibold">
        {title}
      </h3>
      <p className="text-sm opacity-80">{finding}</p>
      <div aria-hidden="true" className="h-36 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={points} margin={{ top: 8, right: 4, bottom: 0, left: 0 }}>
            <XAxis
              dataKey="key"
              ticks={labelled}
              tickFormatter={(key: string) => points.find((point) => point.key === key)?.tick ?? ''}
              tick={AXIS_TICK}
              tickLine={false}
              axisLine={{ stroke: 'var(--chart-grid)' }}
              interval={0}
            />
            <YAxis hide allowDecimals={false} />
            <Tooltip
              content={<PatternTooltip />}
              cursor={{ fill: 'var(--chart-grid)' }}
              isAnimationActive={false}
            />
            <Bar dataKey="count" radius={[3, 3, 0, 0]} maxBarSize={28} isAnimationActive={false}>
              {points.map((point) => (
                <Cell
                  key={point.key}
                  fill={point.top ? 'var(--chart-1-strong)' : 'var(--chart-1)'}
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
