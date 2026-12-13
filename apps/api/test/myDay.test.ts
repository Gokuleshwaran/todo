import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { ALICE, ALICE_AUTH, BOB, BOB_AUTH, createTasksTestApp } from './helpers/tasksApp';

const { app, db } = createTasksTestApp();
const TODAY = '2026-12-14';

const post = (body: Record<string, unknown>, auth = ALICE_AUTH) =>
  request(app).post('/api/v1/tasks').set(auth).send(body);
const patch = (id: string, body: Record<string, unknown>) =>
  request(app).patch(`/api/v1/tasks/${id}`).set(ALICE_AUTH).send(body);
const myDay = (today = TODAY, auth = ALICE_AUTH) =>
  request(app).get(`/api/v1/my-day?today=${today}`).set(auth);
const titles = (tasks: { title: string }[]) => tasks.map((task) => task.title);

beforeEach(() => {
  db.reset();
});

describe('GET /api/v1/my-day', () => {
  it("returns today's planned tasks, finished ones included", async () => {
    await post({ title: 'Planned', my_day_date: TODAY, due_date: TODAY });
    const done = (await post({ title: 'Finished', my_day_date: TODAY })).body.data;
    await request(app)
      .patch(`/api/v1/tasks/${done.id}/complete`)
      .set(ALICE_AUTH)
      .send({ completed: true, today: TODAY });
    await post({ title: 'Not planned' });
    await post({ title: "Bob's", my_day_date: TODAY }, BOB_AUTH);

    const res = await myDay();

    expect(res.status).toBe(200);
    expect(titles(res.body.data.tasks)).toEqual(['Planned', 'Finished']);
    expect(res.body.data.tasks[0]).toMatchObject({ my_day_date: TODAY, due_date: TODAY });
    expect(res.body.data.tracked_seconds).toBe(0);
  });

  it('starts empty on a new day', async () => {
    await post({ title: 'Yesterday', my_day_date: '2026-12-13' });

    expect((await myDay()).body.data.tasks).toEqual([]);
    expect(titles((await myDay('2026-12-13')).body.data.tasks)).toEqual(['Yesterday']);
  });

  it('adds and removes a task through PATCH /tasks/:id', async () => {
    const task = (await post({ title: 'Later' })).body.data;

    const added = await patch(task.id, { my_day_date: TODAY });
    expect(added.status).toBe(200);
    expect(added.body.data.my_day_date).toBe(TODAY);
    expect(titles((await myDay()).body.data.tasks)).toEqual(['Later']);

    const removed = await patch(task.id, { my_day_date: null });
    expect(removed.body.data.my_day_date).toBeNull();
    expect((await myDay()).body.data.tasks).toEqual([]);
  });

  it("sums today's tracked time, without other days or other users", async () => {
    const task = (await post({ title: 'Work' })).body.data;
    const entry = { task_id: task.id, started_at: `${TODAY}T08:00:00Z`, kind: 'timer' };
    db.seed('time_entries', [
      { ...entry, id: 'e1', user_id: ALICE, entry_date: TODAY, duration_seconds: 600 },
      { ...entry, id: 'e2', user_id: ALICE, entry_date: TODAY, duration_seconds: 300 },
      // Still running.
      { ...entry, id: 'e3', user_id: ALICE, entry_date: TODAY, duration_seconds: null },
      { ...entry, id: 'e4', user_id: ALICE, entry_date: '2026-12-13', duration_seconds: 999 },
      { ...entry, id: 'e5', user_id: BOB, entry_date: TODAY, duration_seconds: 999 },
    ]);

    expect((await myDay()).body.data.tracked_seconds).toBe(900);
  });

  it('returns 400 without a valid date and 401 without a token', async () => {
    expect((await request(app).get('/api/v1/my-day').set(ALICE_AUTH)).status).toBe(400);
    expect((await myDay('today')).status).toBe(400);
    expect((await request(app).get(`/api/v1/my-day?today=${TODAY}`)).status).toBe(401);
  });

  it('rejects a my_day_date that is not a date', async () => {
    const task = (await post({ title: 'x' })).body.data;
    expect((await patch(task.id, { my_day_date: 'tomorrow' })).status).toBe(400);
  });
});

describe('GET /api/v1/my-day suggestions', () => {
  const suggestions = async () =>
    (await myDay()).body.data.suggestions as { task: { title: string }; reason: string }[];
  const complete = (id: string) =>
    request(app)
      .patch(`/api/v1/tasks/${id}/complete`)
      .set(ALICE_AUTH)
      .send({ completed: true, today: TODAY });

  it('suggests an unfinished task from a previous My Day', async () => {
    await post({ title: 'Left over', my_day_date: '2026-12-13' });
    await post({ title: 'Older', my_day_date: '2026-12-01' });

    expect(await suggestions()).toMatchObject([
      { task: { title: 'Left over' }, reason: 'carried_over' },
      { task: { title: 'Older' }, reason: 'carried_over' },
    ]);
  });

  it('suggests an overdue task', async () => {
    await post({ title: 'Late', due_date: '2026-12-10' });

    expect(await suggestions()).toMatchObject([{ task: { title: 'Late' }, reason: 'overdue' }]);
  });

  it('suggests a task due today that is not in My Day yet', async () => {
    await post({ title: 'Due', due_date: TODAY });
    await post({ title: 'Already planned', due_date: TODAY, my_day_date: TODAY });

    expect(await suggestions()).toMatchObject([{ task: { title: 'Due' }, reason: 'due_today' }]);
  });

  it('gives one reason per task and orders carried over, overdue, due today', async () => {
    await post({ title: 'Due', due_date: TODAY });
    await post({ title: 'Late', due_date: '2026-12-10' });
    // Left over and overdue at once: listed once, as carried over.
    await post({ title: 'Both', due_date: '2026-12-09', my_day_date: '2026-12-13' });

    expect(await suggestions()).toMatchObject([
      { task: { title: 'Both' }, reason: 'carried_over' },
      { task: { title: 'Late' }, reason: 'overdue' },
      { task: { title: 'Due' }, reason: 'due_today' },
    ]);
  });

  it('leaves out completed tasks, future tasks, subtasks and other users', async () => {
    const done = (await post({ title: 'Done', due_date: '2026-12-10' })).body.data;
    await complete(done.id);
    const doneYesterday = (await post({ title: 'Done plan', my_day_date: '2026-12-13' })).body.data;
    await complete(doneYesterday.id);
    await post({ title: 'Future', due_date: '2026-12-20' });
    await post({ title: 'No date' });
    const parent = (await post({ title: 'Parent', due_date: '2026-12-20' })).body.data;
    await request(app)
      .post(`/api/v1/tasks/${parent.id}/subtasks`)
      .set(ALICE_AUTH)
      .send({ title: 'Step' });
    await post({ title: "Bob's", due_date: '2026-12-10' }, BOB_AUTH);

    expect(await suggestions()).toEqual([]);
  });

  it('a suggestion disappears once it is added or completed', async () => {
    const late = (await post({ title: 'Late', due_date: '2026-12-10' })).body.data;
    const due = (await post({ title: 'Due', due_date: TODAY })).body.data;

    await patch(late.id, { my_day_date: TODAY });
    await complete(due.id);

    const day = (await myDay()).body.data;
    expect(day.suggestions).toEqual([]);
    expect(titles(day.tasks)).toEqual(['Late']);
  });
});
