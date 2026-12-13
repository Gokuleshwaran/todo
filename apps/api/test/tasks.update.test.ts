import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { taskDetailSchema } from '@todo/shared';
import { ALICE_AUTH, BOB_AUTH, createTasksTestApp } from './helpers/tasksApp';

const { app, db } = createTasksTestApp();
const UNKNOWN_ID = '99999999-9999-4999-8999-999999999999';

async function add(body: Record<string, unknown>, auth = ALICE_AUTH) {
  return (await request(app).post('/api/v1/tasks').set(auth).send(body)).body.data;
}

beforeEach(() => {
  db.reset();
});

describe('GET /api/v1/tasks/:id', () => {
  it('returns the task with its subtask count', async () => {
    const task = await add({ title: 'Parent' });
    db.seed('tasks', [
      { ...task, id: '55555555-5555-4555-8555-555555555555', title: 'Child', parent_id: task.id },
    ]);

    const res = await request(app).get(`/api/v1/tasks/${task.id}`).set(ALICE_AUTH);

    expect(res.status).toBe(200);
    expect(taskDetailSchema.safeParse(res.body.data).success).toBe(true);
    expect(res.body.data).toMatchObject({ id: task.id, title: 'Parent', subtask_count: 1 });
  });

  it('returns 404 for an unknown id and for another user’s task', async () => {
    const task = await add({ title: "Alice's" });

    expect((await request(app).get(`/api/v1/tasks/${UNKNOWN_ID}`).set(ALICE_AUTH)).status).toBe(
      404,
    );
    const res = await request(app).get(`/api/v1/tasks/${task.id}`).set(BOB_AUTH);
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('task_not_found');
  });

  it('returns 400 for an id that is not a UUID', async () => {
    expect((await request(app).get('/api/v1/tasks/abc').set(ALICE_AUTH)).status).toBe(400);
  });
});

describe('PATCH /api/v1/tasks/:id', () => {
  it('updates the given fields and leaves the rest', async () => {
    const task = await add({ title: 'Old', priority: 3 });

    const res = await request(app).patch(`/api/v1/tasks/${task.id}`).set(ALICE_AUTH).send({
      title: '  New title ',
      description: 'Details',
      due_date: '2026-12-20',
      due_time: '14:30',
      priority: 1,
    });

    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({
      id: task.id,
      title: 'New title',
      description: 'Details',
      due_date: '2026-12-20',
      due_time: '14:30',
      priority: 1,
      status: 'todo',
    });
  });

  it('clears the due time when the due date is cleared', async () => {
    const task = await add({ title: 'Timed', due_date: '2026-12-20', due_time: '09:00' });

    const res = await request(app)
      .patch(`/api/v1/tasks/${task.id}`)
      .set(ALICE_AUTH)
      .send({ due_date: null });

    expect(res.body.data).toMatchObject({ due_date: null, due_time: null });
  });

  it('rejects a due time on a task without a due date', async () => {
    const task = await add({ title: 'No date' });

    const res = await request(app)
      .patch(`/api/v1/tasks/${task.id}`)
      .set(ALICE_AUTH)
      .send({ due_time: '09:00' });

    expect(res.status).toBe(400);
    expect(res.body.error.details).toMatchObject([{ path: 'body.due_time' }]);
  });

  it('returns 404 for an unknown id', async () => {
    const res = await request(app)
      .patch(`/api/v1/tasks/${UNKNOWN_ID}`)
      .set(ALICE_AUTH)
      .send({ title: 'x' });

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('task_not_found');
  });

  it('cannot change another user’s task', async () => {
    const task = await add({ title: "Alice's" });

    const res = await request(app)
      .patch(`/api/v1/tasks/${task.id}`)
      .set(BOB_AUTH)
      .send({ title: 'Hacked' });

    expect(res.status).toBe(404);
    expect(db.table('tasks')).toMatchObject([{ title: "Alice's" }]);
  });

  it('returns 400 for an empty body, invalid values and fields that cannot be set', async () => {
    const task = await add({ title: 'Task' });
    const patch = (body: Record<string, unknown>) =>
      request(app).patch(`/api/v1/tasks/${task.id}`).set(ALICE_AUTH).send(body);

    expect((await patch({})).status).toBe(400);
    expect((await patch({ priority: 7 })).status).toBe(400);
    expect((await patch({ due_date: '14/12/2026' })).status).toBe(400);
    // status and user_id are not editable here, so on their own they are an empty update.
    expect((await patch({ status: 'done', user_id: UNKNOWN_ID })).status).toBe(400);
  });
});
