import { describe, expect, it } from 'vitest';
import { describeRecurrence, recurrenceSchema } from '../src/schemas/recurrence';
import { createTaskSchema, updateTaskSchema } from '../src/schemas/task';

describe('recurrenceSchema', () => {
  it('accepts daily, weekly with weekdays and monthly rules', () => {
    expect(recurrenceSchema.safeParse({ freq: 'daily', interval: 1 }).success).toBe(true);
    expect(recurrenceSchema.parse({ freq: 'weekly', interval: 2, weekdays: [3, 1, 3] })).toEqual({
      freq: 'weekly',
      interval: 2,
      weekdays: [1, 3],
    });
    expect(recurrenceSchema.safeParse({ freq: 'monthly', interval: 1 }).success).toBe(true);
  });

  it('rejects a bad frequency, interval or weekday', () => {
    expect(recurrenceSchema.safeParse({ freq: 'yearly', interval: 1 }).success).toBe(false);
    expect(recurrenceSchema.safeParse({ freq: 'daily', interval: 0 }).success).toBe(false);
    expect(recurrenceSchema.safeParse({ freq: 'daily', interval: 1.5 }).success).toBe(false);
    expect(recurrenceSchema.safeParse({ freq: 'weekly', interval: 1, weekdays: [7] }).success).toBe(
      false,
    );
    expect(recurrenceSchema.safeParse({ freq: 'weekly', interval: 1, weekdays: [] }).success).toBe(
      false,
    );
    expect(recurrenceSchema.safeParse({ freq: 'daily', interval: 1, weekdays: [1] }).success).toBe(
      false,
    );
  });
});

describe('describeRecurrence', () => {
  it('builds a readable summary', () => {
    expect(describeRecurrence({ freq: 'daily', interval: 1 })).toBe('Every day');
    expect(describeRecurrence({ freq: 'daily', interval: 3 })).toBe('Every 3 days');
    expect(describeRecurrence({ freq: 'weekly', interval: 1 })).toBe('Every week');
    expect(describeRecurrence({ freq: 'weekly', interval: 2, weekdays: [3, 1] })).toBe(
      'Every 2 weeks on Mon, Wed',
    );
    expect(describeRecurrence({ freq: 'monthly', interval: 1 })).toBe('Every month');
    expect(describeRecurrence({ freq: 'monthly', interval: 6 })).toBe('Every 6 months');
  });
});

describe('recurrence on task schemas', () => {
  const rule = { freq: 'daily', interval: 1 };

  it('a new repeating task needs a due date', () => {
    expect(createTaskSchema.safeParse({ title: 'x', recurrence: rule }).success).toBe(false);
    expect(
      createTaskSchema.safeParse({ title: 'x', recurrence: rule, due_date: '2026-12-14' }).success,
    ).toBe(true);
  });

  it('an update cannot clear the date while setting a rule, but can remove the rule', () => {
    expect(updateTaskSchema.safeParse({ due_date: null, recurrence: rule }).success).toBe(false);
    expect(updateTaskSchema.safeParse({ recurrence: null }).success).toBe(true);
    expect(updateTaskSchema.safeParse({ recurrence: rule }).success).toBe(true);
  });
});
