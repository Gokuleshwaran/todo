interface SkeletonProps {
  /** Size and shape, as Tailwind classes. */
  className?: string;
}

/** A grey block standing in for content that is still loading. Purely visual. */
export function Skeleton({ className = '' }: SkeletonProps) {
  return (
    <span
      aria-hidden="true"
      className={`block animate-pulse rounded bg-foreground/10 motion-reduce:animate-none ${className}`}
    />
  );
}
