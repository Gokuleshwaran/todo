import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { ALICE_AUTH, BOB_AUTH, createTasksTestApp } from './helpers/tasksApp';

const { app, db } = createTasksTestApp();

const settings = (auth = ALICE_AUTH) => request(app).get('/api/v1/settings').set(auth);
const save = (body: unknown, auth = ALICE_AUTH) =>
  request(app)
    .put('/api/v1/settings')
    .set(auth)
    .send(body as object);

beforeEach(() => {
  db.reset();
});

describe('GET /api/v1/settings', () => {
  it('returns the defaults for a user who never saved', async () => {
    const res = await settings();

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({ daily_task_goal: null });
  });

  it('requires a token', async () => {
    const res = await request(app).get('/api/v1/settings');

    expect(res.status).toBe(401);
  });
});

describe('PUT /api/v1/settings', () => {
  it('saves the goal and returns it afterwards', async () => {
    const saved = await save({ daily_task_goal: 5 });

    expect(saved.status).toBe(200);
    expect(saved.body.data).toEqual({ daily_task_goal: 5 });
    expect((await settings()).body.data).toEqual({ daily_task_goal: 5 });
  });

  it('changes and clears the goal in the same single row', async () => {
    await save({ daily_task_goal: 5 });
    await save({ daily_task_goal: 8 });
    expect((await settings()).body.data).toEqual({ daily_task_goal: 8 });

    const cleared = await save({ daily_task_goal: null });

    expect(cleared.body.data).toEqual({ daily_task_goal: null });
    expect(db.table('user_settings')).toHaveLength(1);
  });

  it.each([0, 51, 2.5, 'five', undefined])('rejects the goal %s', async (goal) => {
    const res = await save({ daily_task_goal: goal });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('validation_error');
    expect(db.table('user_settings')).toHaveLength(0);
  });

  it('keeps the settings of each user apart', async () => {
    await save({ daily_task_goal: 5 });
    await save({ daily_task_goal: 9 }, BOB_AUTH);

    expect((await settings()).body.data).toEqual({ daily_task_goal: 5 });
    expect((await settings(BOB_AUTH)).body.data).toEqual({ daily_task_goal: 9 });
  });
});
