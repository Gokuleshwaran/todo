import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { taskSchema } from '@todo/shared';
import { ALICE, ALICE_AUTH, BOB_AUTH, createTasksTestApp } from './helpers/tasksApp';

const { app, db } = createTasksTestApp();

beforeEach(() => {
  db.reset();
});

describe('POST /api/v1/tasks', () => {
  it('creates a task with defaults for the caller', async () => {
    const res = await request(app)
      .post('/api/v1/tasks')
      .set(ALICE_AUTH)
      .send({ title: '  Buy milk ' });

    expect(res.status).toBe(201);
    expect(taskSchema.safeParse(res.body.data).success).toBe(true);
    expect(res.body.data).toMatchObject({
      title: 'Buy milk',
      user_id: ALICE,
      status: 'todo',
      priority: 4,
      due_date: null,
      project_id: null,
    });
  });

  it('accepts optional fields', async () => {
    const res = await request(app)
      .post('/api/v1/tasks')
      .set(ALICE_AUTH)
      .send({ title: 'Report', due_date: '2026-12-14', due_time: '09:30', priority: 1 });

    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({ due_date: '2026-12-14', due_time: '09:30', priority: 1 });
  });

  it('returns 400 when the title is missing', async () => {
    const res = await request(app).post('/api/v1/tasks').set(ALICE_AUTH).send({});

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('validation_error');
    expect(res.body.error.details).toMatchObject([{ path: 'body.title' }]);
    expect(db.table('tasks')).toHaveLength(0);
  });

  it('returns 400 for a blank title, an over-long title and a user_id in the body is ignored', async () => {
    expect(
      (await request(app).post('/api/v1/tasks').set(ALICE_AUTH).send({ title: '   ' })).status,
    ).toBe(400);
    expect(
      (
        await request(app)
          .post('/api/v1/tasks')
          .set(ALICE_AUTH)
          .send({ title: 'a'.repeat(501) })
      ).status,
    ).toBe(400);

    const res = await request(app)
      .post('/api/v1/tasks')
      .set(ALICE_AUTH)
      .send({ title: 'Mine', user_id: '22222222-2222-4222-8222-222222222222', status: 'done' });
    expect(res.body.data).toMatchObject({ user_id: ALICE, status: 'todo' });
  });

  it('returns 401 without a token', async () => {
    expect((await request(app).post('/api/v1/tasks').send({ title: 'x' })).status).toBe(401);
  });
});

describe('GET /api/v1/tasks', () => {
  async function add(body: Record<string, unknown>, auth = ALICE_AUTH) {
    return (await request(app).post('/api/v1/tasks').set(auth).send(body)).body.data;
  }

  it("lists only the caller's tasks", async () => {
    await add({ title: "Alice's" });
    await add({ title: "Bob's" }, BOB_AUTH);

    const res = await request(app).get('/api/v1/tasks').set(ALICE_AUTH);

    expect(res.status).toBe(200);
    expect(res.body.data.map((task: { title: string }) => task.title)).toEqual(["Alice's"]);
  });

  it('today view returns tasks due today or overdue, earliest first', async () => {
    await add({ title: 'Today', due_date: '2026-12-13' });
    await add({ title: 'Overdue', due_date: '2026-12-01' });
    await add({ title: 'Tomorrow', due_date: '2026-12-14' });
    await add({ title: 'No date' });

    const res = await request(app).get('/api/v1/tasks?view=today&today=2026-12-13').set(ALICE_AUTH);

    expect(res.body.data.map((task: { title: string }) => task.title)).toEqual([
      'Overdue',
      'Today',
    ]);
  });

  it('today view sorts by priority, then due time, with untimed tasks last', async () => {
    await add({ title: 'P4 early', due_date: '2026-12-13', due_time: '08:00' });
    await add({ title: 'P1 no time', due_date: '2026-12-13', priority: 1 });
    await add({ title: 'P1 late', due_date: '2026-12-13', due_time: '17:00', priority: 1 });
    await add({ title: 'P1 early', due_date: '2026-12-13', due_time: '09:00', priority: 1 });
    await add({ title: 'P2 overdue', due_date: '2026-12-10', priority: 2 });

    const res = await request(app).get('/api/v1/tasks?view=today&today=2026-12-13').set(ALICE_AUTH);

    expect(res.body.data.map((task: { title: string }) => task.title)).toEqual([
      'P1 early',
      'P1 late',
      'P1 no time',
      'P2 overdue',
      'P4 early',
    ]);
  });

  it('inbox view returns tasks without a project', async () => {
    await add({ title: 'Loose' });
    db.seed('tasks', [
      {
        ...(await add({ title: 'Template' })),
        id: '33333333-3333-4333-8333-333333333333',
        title: 'In a project',
        project_id: '44444444-4444-4444-8444-444444444444',
      },
    ]);

    const res = await request(app).get('/api/v1/tasks?view=inbox').set(ALICE_AUTH);

    const titles = res.body.data.map((task: { title: string }) => task.title);
    expect(titles).toContain('Loose');
    expect(titles).not.toContain('In a project');
  });

  it('returns 400 for an unknown view or a today view without a date', async () => {
    expect((await request(app).get('/api/v1/tasks?view=nope').set(ALICE_AUTH)).status).toBe(400);
    expect((await request(app).get('/api/v1/tasks?view=today').set(ALICE_AUTH)).status).toBe(400);
  });
});
