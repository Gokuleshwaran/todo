interface TagChipProps {
  name: string;
  color: string;
}

/** A small coloured label for a tag. */
export function TagChip({ name, color }: TagChipProps) {
  return (
    <span
      style={{ borderColor: color }}
      className="inline-flex max-w-32 shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-xs"
    >
      <span
        aria-hidden="true"
        style={{ backgroundColor: color }}
        className="h-1.5 w-1.5 shrink-0 rounded-full"
      />
      <span className="truncate">{name}</span>
    </span>
  );
}
