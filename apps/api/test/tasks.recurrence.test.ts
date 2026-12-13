import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { anchorRule } from '../src/services/recurrence';
import { ALICE_AUTH, createTasksTestApp } from './helpers/tasksApp';

const { app, db } = createTasksTestApp();

const post = (body: Record<string, unknown>) =>
  request(app).post('/api/v1/tasks').set(ALICE_AUTH).send(body);
const patch = (id: string, body: Record<string, unknown>) =>
  request(app).patch(`/api/v1/tasks/${id}`).set(ALICE_AUTH).send(body);

beforeEach(() => {
  db.reset();
});

describe('anchorRule', () => {
  it('remembers the day of the month for monthly rules only', () => {
    expect(anchorRule({ freq: 'monthly', interval: 1 }, '2026-01-31')).toEqual({
      freq: 'monthly',
      interval: 1,
      month_day: 31,
    });
    expect(anchorRule({ freq: 'weekly', interval: 1, weekdays: [1] }, '2026-01-31')).toEqual({
      freq: 'weekly',
      interval: 1,
      weekdays: [1],
    });
  });
});

describe('repeat rule on tasks', () => {
  it('creates a repeating task', async () => {
    const res = await post({
      title: 'Stand-up',
      due_date: '2026-12-14',
      recurrence: { freq: 'weekly', interval: 2, weekdays: [5, 1, 3] },
    });

    expect(res.status).toBe(201);
    expect(res.body.data.recurrence).toEqual({ freq: 'weekly', interval: 2, weekdays: [1, 3, 5] });
  });

  it('returns 400 for a rule without a due date or an invalid rule', async () => {
    const noDate = await post({ title: 'x', recurrence: { freq: 'daily', interval: 1 } });
    expect(noDate.status).toBe(400);
    expect(noDate.body.error.details).toMatchObject([{ path: 'body.recurrence' }]);

    const bad = await post({
      title: 'x',
      due_date: '2026-12-14',
      recurrence: { freq: 'hourly', interval: 1 },
    });
    expect(bad.status).toBe(400);
  });

  it('sets, changes and removes the rule on an existing task', async () => {
    const task = (await post({ title: 'Report', due_date: '2026-12-31' })).body.data;

    const set = await patch(task.id, { recurrence: { freq: 'monthly', interval: 1 } });
    expect(set.status).toBe(200);
    expect(set.body.data.recurrence).toEqual({ freq: 'monthly', interval: 1, month_day: 31 });

    // Moving the due date moves the day the monthly rule aims for.
    const moved = await patch(task.id, { due_date: '2026-12-10' });
    expect(moved.body.data.recurrence).toEqual({ freq: 'monthly', interval: 1, month_day: 10 });

    const removed = await patch(task.id, { recurrence: null });
    expect(removed.body.data.recurrence).toBeNull();
    expect(removed.body.data.due_date).toBe('2026-12-10');
  });

  it('rejects a rule on a task without a due date, and clearing the date of a repeating task', async () => {
    const plain = (await post({ title: 'No date' })).body.data;
    const set = await patch(plain.id, { recurrence: { freq: 'daily', interval: 1 } });
    expect(set.status).toBe(400);
    expect(set.body.error.details).toMatchObject([{ path: 'body.recurrence' }]);

    const repeating = (
      await post({
        title: 'Daily',
        due_date: '2026-12-14',
        recurrence: { freq: 'daily', interval: 1 },
      })
    ).body.data;
    expect((await patch(repeating.id, { due_date: null })).status).toBe(400);
    // Clearing both together turns it back into a normal task.
    const cleared = await patch(repeating.id, { due_date: null, recurrence: null });
    expect(cleared.body.data).toMatchObject({ due_date: null, recurrence: null });
  });

  it('rejects a rule on a subtask', async () => {
    const parent = (await post({ title: 'Parent', due_date: '2026-12-14' })).body.data;
    const step = (
      await request(app)
        .post(`/api/v1/tasks/${parent.id}/subtasks`)
        .set(ALICE_AUTH)
        .send({ title: 'Step' })
    ).body.data;

    const res = await patch(step.id, { recurrence: { freq: 'daily', interval: 1 } });
    expect(res.status).toBe(400);
  });
});
