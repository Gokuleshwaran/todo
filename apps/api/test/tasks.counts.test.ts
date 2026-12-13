import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { ALICE_AUTH, BOB_AUTH, createTasksTestApp } from './helpers/tasksApp';

const { app, db } = createTasksTestApp();

async function add(body: Record<string, unknown>, auth = ALICE_AUTH) {
  return (await request(app).post('/api/v1/tasks').set(auth).send(body)).body.data;
}

beforeEach(() => {
  db.reset();
});

describe('GET /api/v1/tasks/counts', () => {
  it('counts open inbox tasks and tasks due today or overdue', async () => {
    const project = (
      await request(app).post('/api/v1/projects').set(ALICE_AUTH).send({ name: 'Work' })
    ).body.data;
    await add({ title: 'Inbox, no date' });
    await add({ title: 'Inbox, due today', due_date: '2026-12-13' });
    await add({ title: 'Project, overdue', due_date: '2026-12-01', project_id: project.id });
    await add({ title: 'Project, tomorrow', due_date: '2026-12-14', project_id: project.id });
    const done = await add({ title: 'Done', due_date: '2026-12-13' });
    await request(app)
      .patch(`/api/v1/tasks/${done.id}/complete`)
      .set(ALICE_AUTH)
      .send({ completed: true, today: '2026-12-13' });
    await add({ title: "Bob's", due_date: '2026-12-13' }, BOB_AUTH);

    const res = await request(app).get('/api/v1/tasks/counts?today=2026-12-13').set(ALICE_AUTH);

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({ inbox: 2, today: 2 });
  });

  it('returns 400 without a valid today', async () => {
    expect((await request(app).get('/api/v1/tasks/counts').set(ALICE_AUTH)).status).toBe(400);
    expect(
      (await request(app).get('/api/v1/tasks/counts?today=today').set(ALICE_AUTH)).status,
    ).toBe(400);
  });
});
