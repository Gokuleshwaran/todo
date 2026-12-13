import { describe, expect, it } from 'vitest';
import { beforeDue, fromLocalInput, toLocalInput } from '../src/lib/reminders';

describe('reminder times', () => {
  it('works out the shortcuts from the due date and time', () => {
    expect(beforeDue('2026-12-14', '09:30:00', 0)).toBe('2026-12-14T09:30');
    expect(beforeDue('2026-12-14', '09:30', 10)).toBe('2026-12-14T09:20');
    expect(beforeDue('2026-12-14', '00:30', 60)).toBe('2026-12-13T23:30');
  });

  it('converts between the input value and the stored timestamp without losing the moment', () => {
    const stored = fromLocalInput('2026-12-14T09:20');

    expect(stored).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:00\.000Z$/);
    expect(new Date(stored).getTime()).toBe(new Date(2026, 11, 14, 9, 20).getTime());
    expect(toLocalInput(stored)).toBe('2026-12-14T09:20');
  });
});
