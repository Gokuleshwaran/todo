interface StatTileProps {
  label: string;
  value: string;
  /** A short line under the number. */
  detail?: string;
}

/** One headline number of the dashboard. */
export function StatTile({ label, value, detail }: StatTileProps) {
  return (
    <div className="flex flex-col gap-1 rounded-lg border border-foreground/10 p-4">
      <dt className="text-xs font-medium opacity-70">{label}</dt>
      <dd className="text-2xl font-semibold tracking-tight tabular-nums">{value}</dd>
      {detail && <dd className="text-xs opacity-70">{detail}</dd>}
    </div>
  );
}
