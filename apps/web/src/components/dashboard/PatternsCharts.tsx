import { STATS_PATTERN_DAYS, type Stats } from '@todo/shared';
import { WEEKDAY_HEADINGS } from '@/lib/calendar';
import { busiest, hourLabel, pluralize, WEEKDAY_NAMES } from '@/lib/stats';
import { PatternChart } from './PatternChart';

interface PatternsChartsProps {
  patterns: Stats['patterns'];
}

/** Hours that get a label under the axis. */
const HOUR_TICKS = new Set([0, 6, 12, 18]);

/** On which weekdays and at what time of day tasks get completed. */
export function PatternsCharts({ patterns }: PatternsChartsProps) {
  const topDay = busiest(patterns.by_weekday);
  const topHour = busiest(patterns.by_hour);

  if (topDay === null) {
    return (
      <p className="text-sm opacity-80">
        No tasks were completed in the last {STATS_PATTERN_DAYS} days, so there are no patterns to
        show yet.
      </p>
    );
  }

  return (
    <div className="grid gap-8 md:grid-cols-2">
      <PatternChart
        title={`By weekday, last ${STATS_PATTERN_DAYS} days`}
        finding={`You complete the most on ${WEEKDAY_NAMES[topDay]}s: ${pluralize(patterns.by_weekday[topDay] ?? 0, 'task')}.`}
        unit="Weekday"
        points={patterns.by_weekday.map((count, index) => ({
          key: WEEKDAY_NAMES[index] ?? String(index),
          tick: WEEKDAY_HEADINGS[index] ?? '',
          label: WEEKDAY_NAMES[index] ?? '',
          count,
          top: index === topDay,
        }))}
      />
      <PatternChart
        title={`By time of day, last ${STATS_PATTERN_DAYS} days`}
        finding={
          topHour === null
            ? 'The time of day is not known for these tasks.'
            : `You complete the most around ${hourLabel(topHour)}: ${pluralize(patterns.by_hour[topHour] ?? 0, 'task')}.`
        }
        unit="Hour"
        points={patterns.by_hour.map((count, hour) => ({
          key: String(hour),
          tick: HOUR_TICKS.has(hour) ? hourLabel(hour) : '',
          label: `${hourLabel(hour)} to ${hourLabel((hour + 1) % 24)}`,
          count,
          top: hour === topHour,
        }))}
      />
    </div>
  );
}
