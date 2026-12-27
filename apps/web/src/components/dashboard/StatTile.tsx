import Link from 'next/link';
import type { ReactNode } from 'react';

interface StatTileProps {
  label: string;
  value: string;
  /** A short line under the number. */
  detail?: ReactNode;
  /** A second line, such as the change against the previous period. */
  footer?: ReactNode;
  /** Makes the tile a link to the tasks behind the number. */
  href?: string;
  /** Marks a number that needs attention, such as overdue tasks. */
  tone?: 'default' | 'danger';
}

const frameClass = 'flex h-full flex-col gap-1 rounded-lg border border-foreground/10 p-3 sm:p-4';

/** One headline number of the dashboard. As a link it carries an arrow and reacts to hover. */
export function StatTile({ label, value, detail, footer, href, tone = 'default' }: StatTileProps) {
  const body = (
    <>
      <dt className="flex items-start justify-between gap-2 text-xs font-medium">
        <span className="opacity-70">{label}</span>
        {href && (
          <span
            aria-hidden="true"
            className="opacity-60 transition-transform group-hover:translate-x-0.5 group-hover:opacity-100"
          >
            →
          </span>
        )}
      </dt>
      <dd
        className={
          'text-2xl font-semibold tracking-tight tabular-nums ' +
          (tone === 'danger' ? 'text-danger' : '')
        }
      >
        {value}
      </dd>
      {detail && <dd className="text-xs opacity-70">{detail}</dd>}
      {footer && <dd className="mt-auto pt-2 text-xs opacity-80">{footer}</dd>}
    </>
  );

  // The group keeps each term with its values, whether or not the tile is a link.
  return (
    <div className="min-w-0">
      {href ? (
        <Link
          href={href}
          className={`group ${frameClass} hover:border-foreground/30 hover:bg-foreground/5`}
        >
          {body}
        </Link>
      ) : (
        <div className={frameClass}>{body}</div>
      )}
    </div>
  );
}
