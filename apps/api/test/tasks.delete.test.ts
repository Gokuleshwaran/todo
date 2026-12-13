import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { ALICE_AUTH, BOB_AUTH, createTasksTestApp } from './helpers/tasksApp';

const { app, db } = createTasksTestApp();
const UNKNOWN_ID = '99999999-9999-4999-8999-999999999999';

async function add(title: string) {
  return (await request(app).post('/api/v1/tasks').set(ALICE_AUTH).send({ title })).body.data;
}

beforeEach(() => {
  db.reset();
});

describe('DELETE /api/v1/tasks/:id', () => {
  it('deletes the task and returns 204 with no body', async () => {
    const keep = await add('Keep');
    const remove = await add('Remove');

    const res = await request(app).delete(`/api/v1/tasks/${remove.id}`).set(ALICE_AUTH);

    expect(res.status).toBe(204);
    expect(res.text).toBe('');
    expect(db.table('tasks').map((task) => task.id)).toEqual([keep.id]);
    expect((await request(app).get(`/api/v1/tasks/${remove.id}`).set(ALICE_AUTH)).status).toBe(404);
  });

  it('returns 404 for an unknown id', async () => {
    const res = await request(app).delete(`/api/v1/tasks/${UNKNOWN_ID}`).set(ALICE_AUTH);

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('task_not_found');
  });

  it('returns 404 and deletes nothing for another user’s task', async () => {
    const task = await add("Alice's");

    const res = await request(app).delete(`/api/v1/tasks/${task.id}`).set(BOB_AUTH);

    expect(res.status).toBe(404);
    expect(db.table('tasks')).toHaveLength(1);
  });

  it('returns 400 for an id that is not a UUID and 401 without a token', async () => {
    expect((await request(app).delete('/api/v1/tasks/abc').set(ALICE_AUTH)).status).toBe(400);
    expect((await request(app).delete(`/api/v1/tasks/${UNKNOWN_ID}`)).status).toBe(401);
  });
});
