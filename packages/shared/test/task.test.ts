import { describe, expect, it } from 'vitest';
import {
  completeTaskSchema,
  createTaskSchema,
  listTasksQuerySchema,
  updateTaskSchema,
} from '../src/schemas/task';

describe('createTaskSchema', () => {
  it('trims the title and keeps optional fields', () => {
    expect(createTaskSchema.parse({ title: '  Write report  ', due_date: '2026-12-14' })).toEqual({
      title: 'Write report',
      due_date: '2026-12-14',
    });
  });

  it('rejects an empty or whitespace-only title', () => {
    expect(createTaskSchema.safeParse({ title: '   ' }).success).toBe(false);
    expect(createTaskSchema.safeParse({}).success).toBe(false);
  });

  it('accepts 500 characters and rejects 501', () => {
    expect(createTaskSchema.safeParse({ title: 'a'.repeat(500) }).success).toBe(true);
    expect(createTaskSchema.safeParse({ title: 'a'.repeat(501) }).success).toBe(false);
  });

  it('rejects an invalid date, priority, or a time without a date', () => {
    expect(createTaskSchema.safeParse({ title: 'x', due_date: '2026-02-30' }).success).toBe(false);
    expect(createTaskSchema.safeParse({ title: 'x', priority: 5 }).success).toBe(false);
    expect(createTaskSchema.safeParse({ title: 'x', due_time: '09:00' }).success).toBe(false);
  });
});

describe('updateTaskSchema', () => {
  it('requires at least one field', () => {
    expect(updateTaskSchema.safeParse({}).success).toBe(false);
  });

  it('turns an empty description into null', () => {
    expect(updateTaskSchema.parse({ description: '  ' })).toEqual({ description: null });
  });

  it('rejects clearing the date while setting a time', () => {
    expect(updateTaskSchema.safeParse({ due_date: null, due_time: '09:00' }).success).toBe(false);
    expect(updateTaskSchema.safeParse({ due_date: null, due_time: null }).success).toBe(true);
  });
});

describe('listTasksQuerySchema and completeTaskSchema', () => {
  it('defaults the view and requires today for the today view', () => {
    expect(listTasksQuerySchema.parse({})).toEqual({ view: 'all' });
    expect(listTasksQuerySchema.safeParse({ view: 'today' }).success).toBe(false);
    expect(listTasksQuerySchema.safeParse({ view: 'today', today: '2026-12-13' }).success).toBe(
      true,
    );
  });

  it('requires a boolean and a local date to complete', () => {
    expect(completeTaskSchema.safeParse({ completed: true, today: '2026-12-13' }).success).toBe(
      true,
    );
    expect(completeTaskSchema.safeParse({ completed: 'yes', today: '2026-12-13' }).success).toBe(
      false,
    );
    expect(completeTaskSchema.safeParse({ completed: true }).success).toBe(false);
  });
});
