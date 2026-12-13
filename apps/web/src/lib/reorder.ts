/**
 * The position that moves the item at `index` one place up (-1) or down (+1)
 * in a list sorted by position, or null when it is already at that end.
 * Only the moved item changes: it gets a value between its new neighbours.
 */
export function positionForMove(
  positions: number[],
  index: number,
  direction: -1 | 1,
): number | null {
  const target = index + direction;
  if (index < 0 || index >= positions.length || target < 0 || target >= positions.length) {
    return null;
  }

  const near = positions[target] as number;
  const far = positions[target + direction];
  return far === undefined ? near + direction : (near + far) / 2;
}
