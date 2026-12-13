interface PlaceholderPageProps {
  title: string;
  description: string;
}

/** Stand-in for a view whose own story has not been built yet. */
export function PlaceholderPage({ title, description }: PlaceholderPageProps) {
  return (
    <div className="flex flex-col gap-2">
      <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      <p className="text-sm opacity-70">{description}</p>
    </div>
  );
}
