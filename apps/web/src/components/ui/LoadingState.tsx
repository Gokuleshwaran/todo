import type { ReactNode } from 'react';
import { Skeleton } from './Skeleton';

type Shape = 'list' | 'board' | 'calendar' | 'dashboard';

interface LoadingStateProps {
  /** What is loading, for screen readers, such as "Loading tasks…". */
  label: string;
  /** The outline of the content to come. */
  shape?: Shape;
}

const ROW_WIDTHS = ['w-2/3', 'w-1/2', 'w-3/4', 'w-2/5'];

function ListShape() {
  return (
    <div className="flex flex-col">
      {ROW_WIDTHS.map((width) => (
        <div key={width} className="flex items-center gap-3 border-b border-foreground/10 py-3">
          <Skeleton className="h-4 w-4 shrink-0" />
          <Skeleton className={`h-4 ${width}`} />
        </div>
      ))}
    </div>
  );
}

function BoardShape() {
  return (
    <div className="flex gap-4 overflow-hidden">
      {[3, 2, 1].map((cards) => (
        <div
          key={cards}
          className="flex w-72 shrink-0 flex-col gap-3 rounded-lg border border-foreground/10 p-3"
        >
          <Skeleton className="h-4 w-24" />
          {Array.from({ length: cards }, (_, index) => (
            <Skeleton key={index} className="h-16 w-full" />
          ))}
        </div>
      ))}
    </div>
  );
}

function CalendarShape() {
  return (
    <div className="grid grid-cols-7 gap-px">
      {Array.from({ length: 35 }, (_, index) => (
        <Skeleton key={index} className="h-14 rounded-none md:h-24" />
      ))}
    </div>
  );
}

function DashboardShape() {
  return (
    <div className="flex flex-col gap-10">
      <div className="grid gap-3 lg:grid-cols-5">
        <Skeleton className="h-28 rounded-lg lg:col-span-2" />
        <div className="grid grid-cols-3 gap-3 lg:col-span-3">
          {Array.from({ length: 3 }, (_, index) => (
            <Skeleton key={index} className="h-28 rounded-lg" />
          ))}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <Skeleton key={index} className="h-24 rounded-lg" />
        ))}
      </div>
      <Skeleton className="h-56 rounded-lg" />
    </div>
  );
}

const SHAPES: Record<Shape, () => ReactNode> = {
  list: ListShape,
  board: BoardShape,
  calendar: CalendarShape,
  dashboard: DashboardShape,
};

/** A skeleton of the view while its data loads, announced to screen readers by its label. */
export function LoadingState({ label, shape = 'list' }: LoadingStateProps) {
  const Shape = SHAPES[shape];
  return (
    <div role="status" className="py-2">
      <span className="sr-only">{label}</span>
      <Shape />
    </div>
  );
}
