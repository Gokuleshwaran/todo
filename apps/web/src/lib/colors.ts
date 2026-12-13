/** Readable names for the shared colour palette, for screen readers and menus. */
export const COLOR_NAMES: Record<string, string> = {
  '#64748b': 'Grey',
  '#ef4444': 'Red',
  '#f97316': 'Orange',
  '#eab308': 'Yellow',
  '#22c55e': 'Green',
  '#14b8a6': 'Teal',
  '#3b82f6': 'Blue',
  '#8b5cf6': 'Purple',
  '#ec4899': 'Pink',
};

export function colorName(color: string): string {
  return COLOR_NAMES[color] ?? color;
}
