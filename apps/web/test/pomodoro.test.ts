import { describe, expect, it } from 'vitest';
import { breakMinutesFrom, parseMinutes, secondsLeft, workMinutesFrom } from '../src/lib/pomodoro';

describe('pomodoro settings', () => {
  it('defaults to 25 and 5 minutes', () => {
    expect(workMinutesFrom('')).toBe(25);
    expect(breakMinutesFrom('')).toBe(5);
    expect(workMinutesFrom('abc')).toBe(25);
  });

  it('keeps stored values within range', () => {
    expect(workMinutesFrom('50')).toBe(50);
    expect(workMinutesFrom('0')).toBe(1);
    expect(workMinutesFrom('999')).toBe(180);
    expect(breakMinutesFrom('90')).toBe(60);
    expect(parseMinutes('12.6', 5, 60)).toBe(13);
  });
});

describe('secondsLeft', () => {
  it('is derived from the start time, so it is right after a reload', () => {
    const started = '2026-12-14T08:00:00.000Z';
    expect(secondsLeft(started, 1500, Date.parse('2026-12-14T08:10:00.000Z'))).toBe(900);
    expect(secondsLeft(started, 1500, Date.parse('2026-12-14T08:25:00.000Z'))).toBe(0);
    expect(secondsLeft(started, 1500, Date.parse('2026-12-14T08:30:00.000Z'))).toBe(-300);
  });
});
