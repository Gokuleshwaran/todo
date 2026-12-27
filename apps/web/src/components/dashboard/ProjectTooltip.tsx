interface ProjectTooltipProps {
  active?: boolean;
  payload?: readonly { payload?: { name?: string; text?: string } }[];
}

/** What a hovered bar stands for: the project and its exact value. */
export function ProjectTooltip({ active, payload }: ProjectTooltipProps) {
  const point = payload?.[0]?.payload;
  if (!active || !point) return null;

  return (
    <div className="rounded-md border border-foreground/15 bg-background px-3 py-2 text-xs shadow-md">
      <p className="font-medium">{point.name}</p>
      <p className="opacity-80">{point.text}</p>
    </div>
  );
}
