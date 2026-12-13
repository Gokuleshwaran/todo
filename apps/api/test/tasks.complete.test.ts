import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { completionPatch } from '../src/services/tasks';
import { ALICE_AUTH, BOB_AUTH, createTasksTestApp } from './helpers/tasksApp';

const { app, db } = createTasksTestApp();
const UNKNOWN_ID = '99999999-9999-4999-8999-999999999999';

async function add(body: Record<string, unknown>) {
  return (await request(app).post('/api/v1/tasks').set(ALICE_AUTH).send(body)).body.data;
}

function complete(id: string, body: Record<string, unknown>, auth = ALICE_AUTH) {
  return request(app).patch(`/api/v1/tasks/${id}/complete`).set(auth).send(body);
}

beforeEach(() => {
  db.reset();
});

describe('completionPatch', () => {
  it('sets done, the timestamp and the local date when completing', () => {
    const now = new Date('2026-12-13T18:45:00.000Z');

    expect(completionPatch(true, '2026-12-14', now)).toEqual({
      status: 'done',
      completed_at: '2026-12-13T18:45:00.000Z',
      completed_on: '2026-12-14',
    });
  });

  it('clears them when reopening', () => {
    expect(completionPatch(false, '2026-12-14')).toEqual({
      status: 'todo',
      completed_at: null,
      completed_on: null,
    });
  });
});

describe('PATCH /api/v1/tasks/:id/complete', () => {
  it('completes a task with the caller’s local date', async () => {
    const task = await add({ title: 'Finish me' });

    const res = await complete(task.id, { completed: true, today: '2026-12-13' });

    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ status: 'done', completed_on: '2026-12-13' });
    expect(Date.parse(res.body.data.completed_at)).not.toBeNaN();
  });

  it('moves the task from the active views to the completed view', async () => {
    const task = await add({ title: 'Finish me', due_date: '2026-12-13' });
    await complete(task.id, { completed: true, today: '2026-12-13' });

    const titles = async (query: string) =>
      (await request(app).get(`/api/v1/tasks?${query}`).set(ALICE_AUTH)).body.data.map(
        (item: { title: string }) => item.title,
      );

    expect(await titles('view=today&today=2026-12-13')).toEqual([]);
    expect(await titles('view=inbox')).toEqual([]);
    expect(await titles('view=completed')).toEqual(['Finish me']);
  });

  it('reopens a completed task', async () => {
    const task = await add({ title: 'Oops' });
    await complete(task.id, { completed: true, today: '2026-12-13' });

    const res = await complete(task.id, { completed: false, today: '2026-12-13' });

    expect(res.body.data).toMatchObject({ status: 'todo', completed_at: null, completed_on: null });
  });

  it('keeps the original completion time when completed twice', async () => {
    const task = await add({ title: 'Twice' });
    const first = await complete(task.id, { completed: true, today: '2026-12-13' });

    const second = await complete(task.id, { completed: true, today: '2026-12-20' });

    expect(second.body.data.completed_at).toBe(first.body.data.completed_at);
    expect(second.body.data.completed_on).toBe('2026-12-13');
  });

  it('returns 404 for an unknown id or another user’s task', async () => {
    const task = await add({ title: "Alice's" });

    expect((await complete(UNKNOWN_ID, { completed: true, today: '2026-12-13' })).status).toBe(404);
    expect(
      (await complete(task.id, { completed: true, today: '2026-12-13' }, BOB_AUTH)).status,
    ).toBe(404);
    expect(db.table('tasks')).toMatchObject([{ status: 'todo' }]);
  });

  it('returns 400 when completed or today is missing or invalid', async () => {
    const task = await add({ title: 'Task' });

    expect((await complete(task.id, { completed: true })).status).toBe(400);
    expect((await complete(task.id, { today: '2026-12-13' })).status).toBe(400);
    expect((await complete(task.id, { completed: true, today: 'yesterday' })).status).toBe(400);
  });
});
