'use client';

import { PROJECT_COLORS } from '@todo/shared';
import { colorName } from '@/lib/colors';

interface ColorPickerProps {
  /** Shared `name` of the radio group. */
  name: string;
  value: string;
  onChange: (color: string) => void;
}

/** Radio group over the fixed colour palette; arrow keys move between colours. */
export function ColorPicker({ name, value, onChange }: ColorPickerProps) {
  return (
    <fieldset className="flex flex-col gap-1">
      <legend className="text-sm font-medium">Colour</legend>
      <div className="flex flex-wrap gap-2 pt-1">
        {PROJECT_COLORS.map((color) => (
          <label key={color} className="cursor-pointer">
            <input
              type="radio"
              name={name}
              value={color}
              checked={value === color}
              onChange={() => onChange(color)}
              className="peer sr-only"
            />
            <span
              style={{ backgroundColor: color }}
              className="block h-6 w-6 rounded-full ring-foreground ring-offset-2 ring-offset-background peer-checked:ring-2 peer-focus-visible:ring-2"
            />
            <span className="sr-only">{colorName(color)}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
