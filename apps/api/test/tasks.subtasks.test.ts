import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { ALICE_AUTH, BOB_AUTH, createTasksTestApp } from './helpers/tasksApp';

const { app, db } = createTasksTestApp();
const UNKNOWN_ID = '99999999-9999-4999-8999-999999999999';

async function addTask(title: string) {
  return (await request(app).post('/api/v1/tasks').set(ALICE_AUTH).send({ title })).body.data;
}

function addSubtask(parentId: string, body: Record<string, unknown>, auth = ALICE_AUTH) {
  return request(app).post(`/api/v1/tasks/${parentId}/subtasks`).set(auth).send(body);
}

async function getTask(id: string) {
  return (await request(app).get(`/api/v1/tasks/${id}`).set(ALICE_AUTH)).body.data;
}

const subtaskTitles = (task: { subtasks: { title: string }[] }) =>
  task.subtasks.map((subtask) => subtask.title);

beforeEach(() => {
  db.reset();
});

describe('POST /api/v1/tasks/:id/subtasks', () => {
  it('adds subtasks in order and returns them on the parent', async () => {
    const parent = await addTask('Release');

    const first = await addSubtask(parent.id, { title: '  Write notes ' });
    await addSubtask(parent.id, { title: 'Tag version' });

    expect(first.status).toBe(201);
    expect(first.body.data).toMatchObject({
      title: 'Write notes',
      parent_id: parent.id,
      status: 'todo',
      subtasks: [],
    });

    const loaded = await getTask(parent.id);
    expect(loaded.subtask_count).toBe(2);
    expect(loaded.subtasks).toMatchObject([
      { title: 'Write notes', status: 'todo' },
      { title: 'Tag version', status: 'todo' },
    ]);
    expect(Object.keys(loaded.subtasks[0]).sort()).toEqual(['id', 'position', 'status', 'title']);
  });

  it('rejects a subtask of a subtask', async () => {
    const parent = await addTask('Release');
    const child = (await addSubtask(parent.id, { title: 'Step' })).body.data;

    const res = await addSubtask(child.id, { title: 'Too deep' });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('invalid_parent');
    expect(db.table('tasks')).toHaveLength(2);
  });

  it('returns 400 without a title and 404 for an unknown or foreign parent', async () => {
    const parent = await addTask('Release');

    expect((await addSubtask(parent.id, {})).status).toBe(400);
    expect((await addSubtask(UNKNOWN_ID, { title: 'x' })).status).toBe(404);
    expect((await addSubtask(parent.id, { title: 'x' }, BOB_AUTH)).status).toBe(404);
  });
});

describe('subtasks through the normal task endpoints', () => {
  it('do not appear as rows in list views, counts or search', async () => {
    const parent = await addTask('Release');
    await addSubtask(parent.id, { title: 'Hidden step' });

    const list = async (query: string) =>
      (await request(app).get(`/api/v1/tasks?${query}`).set(ALICE_AUTH)).body.data.map(
        (task: { title: string }) => task.title,
      );

    expect(await list('view=inbox')).toEqual(['Release']);
    expect(await list('view=search&search=step')).toEqual([]);
    const counts = await request(app).get('/api/v1/tasks/counts?today=2026-12-14').set(ALICE_AUTH);
    expect(counts.body.data.inbox).toBe(1);

    const inbox = await request(app).get('/api/v1/tasks?view=inbox').set(ALICE_AUTH);
    expect(subtaskTitles(inbox.body.data[0])).toEqual(['Hidden step']);
  });

  it('rename, tick off, reorder and delete a subtask', async () => {
    const parent = await addTask('Release');
    const one = (await addSubtask(parent.id, { title: 'One' })).body.data;
    const two = (await addSubtask(parent.id, { title: 'Two' })).body.data;
    const three = (await addSubtask(parent.id, { title: 'Three' })).body.data;

    await request(app).patch(`/api/v1/tasks/${one.id}`).set(ALICE_AUTH).send({ title: 'First' });
    await request(app)
      .patch(`/api/v1/tasks/${two.id}/complete`)
      .set(ALICE_AUTH)
      .send({ completed: true, today: '2026-12-14' });
    // Move "Three" to the top.
    const moved = await request(app)
      .patch(`/api/v1/tasks/${three.id}`)
      .set(ALICE_AUTH)
      .send({ position: one.position - 1 });
    expect(moved.status).toBe(200);

    let loaded = await getTask(parent.id);
    expect(loaded.subtasks).toMatchObject([
      { title: 'Three', status: 'todo' },
      { title: 'First', status: 'todo' },
      { title: 'Two', status: 'done' },
    ]);

    expect((await request(app).delete(`/api/v1/tasks/${one.id}`).set(ALICE_AUTH)).status).toBe(204);
    loaded = await getTask(parent.id);
    expect(subtaskTitles(loaded)).toEqual(['Three', 'Two']);
  });

  it('completing the parent does not need the subtasks to be done', async () => {
    const parent = await addTask('Release');
    await addSubtask(parent.id, { title: 'Open step' });

    const res = await request(app)
      .patch(`/api/v1/tasks/${parent.id}/complete`)
      .set(ALICE_AUTH)
      .send({ completed: true, today: '2026-12-14' });

    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ status: 'done', subtasks: [{ status: 'todo' }] });
  });

  it('a completed subtask is not listed in the completed view', async () => {
    const parent = await addTask('Release');
    const step = (await addSubtask(parent.id, { title: 'Step' })).body.data;
    await request(app)
      .patch(`/api/v1/tasks/${step.id}/complete`)
      .set(ALICE_AUTH)
      .send({ completed: true, today: '2026-12-14' });

    const res = await request(app).get('/api/v1/tasks?view=completed').set(ALICE_AUTH);
    expect(res.body.data).toEqual([]);
  });
});
