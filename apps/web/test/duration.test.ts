import { describe, expect, it } from 'vitest';
import { formatClock, formatDuration } from '../src/lib/duration';

describe('formatDuration', () => {
  it('shows minutes, then hours and minutes', () => {
    expect(formatDuration(0)).toBe('0m');
    expect(formatDuration(2700)).toBe('45m');
    expect(formatDuration(3600)).toBe('1h');
    expect(formatDuration(4800)).toBe('1h 20m');
    expect(formatDuration(29)).toBe('0m');
    expect(formatDuration(31)).toBe('1m');
    expect(formatDuration(-5)).toBe('0m');
  });
});

describe('formatClock', () => {
  it('shows minutes and seconds, with hours once there are any', () => {
    expect(formatClock(0)).toBe('00:00');
    expect(formatClock(249)).toBe('04:09');
    expect(formatClock(3723)).toBe('1:02:03');
    expect(formatClock(-3)).toBe('00:00');
    expect(formatClock(59.9)).toBe('00:59');
  });
});
