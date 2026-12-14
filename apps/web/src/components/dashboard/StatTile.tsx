import Link from 'next/link';

interface StatTileProps {
  label: string;
  value: string;
  /** A short line under the number. */
  detail?: string;
  /** Makes the tile a link to the tasks behind the number. */
  href?: string;
  /** Marks a number that needs attention, such as overdue tasks. */
  tone?: 'default' | 'danger';
}

const frameClass = 'flex h-full flex-col gap-1 rounded-lg border border-foreground/10 p-4';

/** One headline number of the dashboard. */
export function StatTile({ label, value, detail, href, tone = 'default' }: StatTileProps) {
  const body = (
    <>
      <dt className="text-xs font-medium opacity-70">{label}</dt>
      <dd
        className={
          'text-2xl font-semibold tracking-tight tabular-nums ' +
          (tone === 'danger' ? 'text-danger' : '')
        }
      >
        {value}
      </dd>
      {detail && <dd className="text-xs opacity-70">{detail}</dd>}
    </>
  );

  // The group keeps each term with its values, whether or not the tile is a link.
  return (
    <div className="min-w-0">
      {href ? (
        <Link href={href} className={`${frameClass} hover:bg-foreground/5`}>
          {body}
        </Link>
      ) : (
        <div className={frameClass}>{body}</div>
      )}
    </div>
  );
}
