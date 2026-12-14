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

describe('secondsFromFields and durationError', () => {
  it('turns hours and minutes into seconds', async () => {
    const { secondsFromFields } = await import('../src/lib/duration');
    expect(secondsFromFields('1', '30')).toBe(5400);
    expect(secondsFromFields('', '45')).toBe(2700);
    expect(secondsFromFields('2', '')).toBe(7200);
    expect(secondsFromFields('1.5', '0')).toBeNull();
    expect(secondsFromFields('-1', '0')).toBeNull();
    expect(secondsFromFields('x', '0')).toBeNull();
  });

  it('accepts more than 0 and at most 24 hours', async () => {
    const { durationError } = await import('../src/lib/duration');
    expect(durationError(0)).toMatch(/more than 0/);
    expect(durationError(null)).toMatch(/whole numbers/);
    expect(durationError(86_401)).toMatch(/at most 24 hours/);
    expect(durationError(86_400)).toBeNull();
    expect(durationError(60)).toBeNull();
  });
});
