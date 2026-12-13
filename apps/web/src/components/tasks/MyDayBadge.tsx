/** Sun icon on tasks planned for today in My Day. */
export function MyDayBadge() {
  return (
    <span className="inline-flex shrink-0 text-amber-500" title="In My Day">
      <svg
        aria-hidden="true"
        viewBox="0 0 16 16"
        className="h-4 w-4 fill-none stroke-current"
        strokeWidth="1.5"
        strokeLinecap="round"
      >
        <circle cx="8" cy="8" r="3" />
        <path d="M8 1v1.5M8 13.5V15M1 8h1.5M13.5 8H15M3.05 3.05l1.06 1.06M11.89 11.89l1.06 1.06M3.05 12.95l1.06-1.06M11.89 4.11l1.06-1.06" />
      </svg>
      <span className="sr-only">In My Day</span>
    </span>
  );
}
