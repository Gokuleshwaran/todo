import { describe, expect, it } from 'vitest';
import { positionForMove } from '@/lib/reorder';

/** Applies the move and returns the resulting order of the original indexes. */
function orderAfter(positions: number[], index: number, direction: -1 | 1): number[] {
  const moved = positionForMove(positions, index, direction);
  if (moved === null) return positions.map((_, i) => i);
  return positions
    .map((position, i) => ({ i, position: i === index ? moved : position }))
    .sort((a, b) => a.position - b.position)
    .map((item) => item.i);
}

describe('positionForMove', () => {
  const positions = [1, 2, 3, 4];

  it('moves an item up and down by one place', () => {
    expect(orderAfter(positions, 2, -1)).toEqual([0, 2, 1, 3]);
    expect(orderAfter(positions, 1, 1)).toEqual([0, 2, 1, 3]);
  });

  it('moves to the very top and bottom', () => {
    expect(orderAfter(positions, 1, -1)).toEqual([1, 0, 2, 3]);
    expect(orderAfter(positions, 2, 1)).toEqual([0, 1, 3, 2]);
  });

  it('returns null at the ends and for a bad index', () => {
    expect(positionForMove(positions, 0, -1)).toBeNull();
    expect(positionForMove(positions, 3, 1)).toBeNull();
    expect(positionForMove(positions, 9, 1)).toBeNull();
  });
});
