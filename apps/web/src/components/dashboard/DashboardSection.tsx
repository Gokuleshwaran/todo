import { useId, type ReactNode } from 'react';

interface DashboardSectionProps {
  title: string;
  /** What the section covers, such as the selected range. */
  note?: string;
  children: ReactNode;
}

/** A titled part of the dashboard that says which period its numbers cover. */
export function DashboardSection({ title, note, children }: DashboardSectionProps) {
  const headingId = useId();

  return (
    <section aria-labelledby={headingId} className="flex min-w-0 flex-col gap-4">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 border-b border-foreground/10 pb-2">
        <h2 id={headingId} className="text-base font-semibold">
          {title}
        </h2>
        {note && <p className="text-xs opacity-70">{note}</p>}
      </div>
      {children}
    </section>
  );
}
