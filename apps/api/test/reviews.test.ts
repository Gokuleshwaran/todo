import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { ALICE_AUTH, BOB_AUTH, createTasksTestApp } from './helpers/tasksApp';

const { app, db } = createTasksTestApp();
const DAY = '2026-12-14';

const post = (body: Record<string, unknown>, auth = ALICE_AUTH) =>
  request(app).post('/api/v1/tasks').set(auth).send(body);
const complete = (id: string, today = DAY) =>
  request(app)
    .patch(`/api/v1/tasks/${id}/complete`)
    .set(ALICE_AUTH)
    .send({ completed: true, today });
const addTime = (taskId: string, seconds: number, date = DAY, auth = ALICE_AUTH) =>
  request(app)
    .post('/api/v1/time-entries')
    .set(auth)
    .send({ task_id: taskId, entry_date: date, duration_seconds: seconds });
const review = (date = DAY, auth = ALICE_AUTH) =>
  request(app).get(`/api/v1/reviews/${date}`).set(auth);
const save = (note: unknown, date = DAY, auth = ALICE_AUTH) =>
  request(app).put(`/api/v1/reviews/${date}`).set(auth).send({ note });
const titles = (tasks: { title: string }[]) => tasks.map((task) => task.title);

beforeEach(() => {
  db.reset();
});

describe('GET /api/v1/reviews/:date', () => {
  it('returns an empty review for a day with nothing on it', async () => {
    const res = await review();

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({
      review_date: DAY,
      note: null,
      updated_at: null,
      completed_tasks: [],
      unfinished_my_day_tasks: [],
      total_seconds: 0,
      time_by_task: [],
    });
  });

  it('lists the tasks completed that day, not those of other days', async () => {
    const project = (
      await request(app).post('/api/v1/projects').set(ALICE_AUTH).send({ name: 'Work' })
    ).body.data;
    const a = (await post({ title: 'Done today', project_id: project.id })).body.data;
    const b = (await post({ title: 'Done yesterday' })).body.data;
    await post({ title: 'Still open' });
    await complete(a.id);
    await complete(b.id, '2026-12-13');

    const res = await review();

    expect(titles(res.body.data.completed_tasks)).toEqual(['Done today']);
    expect(res.body.data.completed_tasks[0].project_id).toBe(project.id);
    expect(titles((await review('2026-12-13')).body.data.completed_tasks)).toEqual([
      'Done yesterday',
    ]);
  });

  it('lists My Day tasks that were not finished', async () => {
    await post({ title: 'Planned, open', my_day_date: DAY });
    const done = (await post({ title: 'Planned, done', my_day_date: DAY })).body.data;
    await complete(done.id);
    await post({ title: 'Planned for another day', my_day_date: '2026-12-13' });

    const res = await review();

    expect(titles(res.body.data.unfinished_my_day_tasks)).toEqual(['Planned, open']);
    expect(titles(res.body.data.completed_tasks)).toEqual(['Planned, done']);
  });

  it('totals the time tracked that day, per task with most time first', async () => {
    const small = (await post({ title: 'Small' })).body.data;
    const big = (await post({ title: 'Big' })).body.data;
    await addTime(small.id, 600);
    await addTime(big.id, 1800);
    await addTime(big.id, 1200);
    await addTime(big.id, 999, '2026-12-13');

    const res = await review();

    expect(res.body.data.total_seconds).toBe(3600);
    expect(res.body.data.time_by_task).toEqual([
      { task_id: big.id, title: 'Big', seconds: 3000 },
      { task_id: small.id, title: 'Small', seconds: 600 },
    ]);
  });

  it("does not show another user's day", async () => {
    const theirs = (await post({ title: 'Theirs', my_day_date: DAY }, BOB_AUTH)).body.data;
    await addTime(theirs.id, 600, DAY, BOB_AUTH);
    await save('Bob was here', DAY, BOB_AUTH);

    const res = await review();

    expect(res.body.data).toMatchObject({
      note: null,
      unfinished_my_day_tasks: [],
      total_seconds: 0,
    });
  });

  it('returns 400 for a date that is not a date and 401 without a token', async () => {
    expect((await review('today')).status).toBe(400);
    expect((await request(app).get(`/api/v1/reviews/${DAY}`)).status).toBe(401);
  });
});

describe('PUT /api/v1/reviews/:date', () => {
  it('creates the note, then updates the same row', async () => {
    const first = await save('Good day.');
    expect(first.status).toBe(200);
    expect(first.body.data).toMatchObject({ review_date: DAY, note: 'Good day.' });
    expect(first.body.data.updated_at).toEqual(expect.any(String));

    const second = await save('Good day. Shipped the report.');
    expect(second.body.data.note).toBe('Good day. Shipped the report.');

    expect(db.table('daily_reviews')).toHaveLength(1);
    expect((await review()).body.data.note).toBe('Good day. Shipped the report.');
  });

  it('keeps one note per day, and past days can be edited', async () => {
    await save('Today');
    await save('Yesterday', '2026-12-13');
    await save('Yesterday, edited', '2026-12-13');

    expect(db.table('daily_reviews')).toHaveLength(2);
    expect((await review('2026-12-13')).body.data.note).toBe('Yesterday, edited');
    expect((await review()).body.data.note).toBe('Today');
  });

  it('an empty note clears it', async () => {
    await save('Something');

    const res = await save('   ');

    expect(res.body.data.note).toBeNull();
  });

  it('returns 400 for a missing or too long note and a bad date', async () => {
    expect((await save(undefined)).status).toBe(400);
    expect((await save(42)).status).toBe(400);
    expect((await save('x'.repeat(20_001))).status).toBe(400);
    expect((await save('ok', '2026-13-40')).status).toBe(400);
  });
});
