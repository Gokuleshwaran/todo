interface MeasureToggleProps<T extends string> {
  /** What the buttons choose between, for screen readers. */
  label: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}

/** A small group of buttons that switches a chart between measures. */
export function MeasureToggle<T extends string>({
  label,
  options,
  value,
  onChange,
}: MeasureToggleProps<T>) {
  return (
    <div role="group" aria-label={label} className="flex rounded-md border border-foreground/20">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          className={`px-3 py-1.5 text-xs first:rounded-l-md last:rounded-r-md ${
            option.value === value ? 'bg-foreground/10 font-medium' : 'hover:bg-foreground/5'
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
