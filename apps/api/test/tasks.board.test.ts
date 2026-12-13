import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { ALICE_AUTH, BOB_AUTH, createTasksTestApp } from './helpers/tasksApp';

const { app, db } = createTasksTestApp();
const TODAY = '2026-12-14';

const post = (body: Record<string, unknown>, auth = ALICE_AUTH) =>
  request(app).post('/api/v1/tasks').set(auth).send(body);
const patch = (id: string, body: Record<string, unknown>, auth = ALICE_AUTH) =>
  request(app).patch(`/api/v1/tasks/${id}`).set(auth).send(body);
const reorder = (items: unknown, auth = ALICE_AUTH) =>
  request(app).patch('/api/v1/tasks/reorder').set(auth).send({ items });
const board = (query = '') =>
  request(app).get(`/api/v1/tasks?view=board&today=${TODAY}${query}`).set(ALICE_AUTH);

beforeEach(() => {
  db.reset();
});

describe('PATCH /api/v1/tasks/:id with status', () => {
  it('moves a task to in_progress and back', async () => {
    const task = (await post({ title: 'Card' })).body.data;

    const moved = await patch(task.id, { status: 'in_progress' });
    expect(moved.status).toBe(200);
    expect(moved.body.data).toMatchObject({ status: 'in_progress', completed_at: null });

    const back = await patch(task.id, { status: 'todo' });
    expect(back.body.data.status).toBe('todo');
  });

  it('moving to done completes the task; moving out reopens it', async () => {
    const task = (await post({ title: 'Card' })).body.data;

    const done = await patch(task.id, { status: 'done', today: TODAY });
    expect(done.status).toBe(200);
    expect(done.body.data).toMatchObject({ status: 'done', completed_on: TODAY });
    expect(done.body.data.completed_at).toEqual(expect.any(String));

    const reopened = await patch(task.id, { status: 'in_progress' });
    expect(reopened.body.data).toMatchObject({
      status: 'in_progress',
      completed_at: null,
      completed_on: null,
    });
  });

  it('moving a repeating task to done creates the next occurrence', async () => {
    const task = (
      await post({
        title: 'Stand-up',
        due_date: TODAY,
        recurrence: { freq: 'daily', interval: 1 },
      })
    ).body.data;

    const done = await patch(task.id, { status: 'done', today: TODAY });

    expect(done.body.data).toMatchObject({ status: 'done', recurrence: null });
    const open = (await request(app).get('/api/v1/tasks?view=all').set(ALICE_AUTH)).body.data;
    expect(open).toMatchObject([
      { title: 'Stand-up', due_date: '2026-12-15', recurrence: { freq: 'daily', interval: 1 } },
    ]);
  });

  it('returns 400 for done without today or an unknown status', async () => {
    const task = (await post({ title: 'Card' })).body.data;

    const noToday = await patch(task.id, { status: 'done' });
    expect(noToday.status).toBe(400);
    expect(noToday.body.error.details).toMatchObject([{ path: 'body.today' }]);
    expect((await patch(task.id, { status: 'blocked' })).status).toBe(400);
  });
});

describe('PATCH /api/v1/tasks/reorder', () => {
  it('saves the positions', async () => {
    const a = (await post({ title: 'A' })).body.data;
    const b = (await post({ title: 'B' })).body.data;

    const res = await reorder([
      { id: b.id, position: 1 },
      { id: a.id, position: 2 },
    ]);

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(2);
    const cards = (await board()).body.data;
    expect(cards.map((task: { title: string }) => task.title)).toEqual(['B', 'A']);
  });

  it('returns 400 for an empty or repeated list and 401 without a token', async () => {
    const a = (await post({ title: 'A' })).body.data;

    expect((await reorder([])).status).toBe(400);
    expect(
      (
        await reorder([
          { id: a.id, position: 1 },
          { id: a.id, position: 2 },
        ])
      ).status,
    ).toBe(400);
    expect((await reorder([{ id: 'nope', position: 1 }])).status).toBe(400);
    expect((await request(app).patch('/api/v1/tasks/reorder').send({ items: [] })).status).toBe(
      401,
    );
  });

  it('returns 404 and changes nothing when a task belongs to someone else', async () => {
    const mine = (await post({ title: 'Mine' })).body.data;
    const theirs = (await post({ title: 'Theirs' }, BOB_AUTH)).body.data;

    const res = await reorder([
      { id: mine.id, position: 5 },
      { id: theirs.id, position: 6 },
    ]);

    expect(res.status).toBe(404);
    expect(db.table('tasks').map((row) => row.position)).toEqual([0, 0]);
  });
});

describe('GET /api/v1/tasks?view=board', () => {
  it('returns open tasks and those completed in the last 7 days', async () => {
    await post({ title: 'Open' });
    const doing = (await post({ title: 'Doing' })).body.data;
    await patch(doing.id, { status: 'in_progress' });
    const recent = (await post({ title: 'Done 6 days ago' })).body.data;
    await patch(recent.id, { status: 'done', today: '2026-12-08' });
    const old = (await post({ title: 'Done 7 days ago' })).body.data;
    await patch(old.id, { status: 'done', today: '2026-12-07' });

    const res = await board();

    expect(res.status).toBe(200);
    expect(res.body.data.map((task: { title: string }) => task.title).sort()).toEqual([
      'Doing',
      'Done 6 days ago',
      'Open',
    ]);
  });

  it('narrows to one project and leaves out subtasks', async () => {
    const project = (
      await request(app).post('/api/v1/projects').set(ALICE_AUTH).send({ name: 'Work' })
    ).body.data;
    const inProject = (await post({ title: 'In project', project_id: project.id })).body.data;
    await post({ title: 'Elsewhere' });
    await request(app)
      .post(`/api/v1/tasks/${inProject.id}/subtasks`)
      .set(ALICE_AUTH)
      .send({ title: 'Step' });

    const res = await board(`&project_id=${project.id}`);

    expect(res.body.data.map((task: { title: string }) => task.title)).toEqual(['In project']);
  });

  it('returns 400 without today', async () => {
    const res = await request(app).get('/api/v1/tasks?view=board').set(ALICE_AUTH);
    expect(res.status).toBe(400);
  });
});
