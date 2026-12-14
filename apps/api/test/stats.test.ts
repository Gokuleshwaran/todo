import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { completedPerWeek, streaks } from '../src/services/stats';
import { ALICE, ALICE_AUTH, BOB_AUTH, createTasksTestApp } from './helpers/tasksApp';

const { app, db } = createTasksTestApp();
/** A Monday. */
const DAY = '2026-12-14';

const post = (body: Record<string, unknown>, auth = ALICE_AUTH) =>
  request(app).post('/api/v1/tasks').set(auth).send(body);
const complete = (id: string, today = DAY, auth = ALICE_AUTH) =>
  request(app).patch(`/api/v1/tasks/${id}/complete`).set(auth).send({ completed: true, today });
/** Creates a task and completes it on `date`. */
const finish = async (date = DAY, body: Record<string, unknown> = {}, auth = ALICE_AUTH) => {
  const task = (await post({ title: `Done ${date}`, ...body }, auth)).body.data;
  await complete(task.id, date, auth);
  return task;
};
const addTime = (taskId: string, seconds: number, date = DAY, auth = ALICE_AUTH) =>
  request(app)
    .post('/api/v1/time-entries')
    .set(auth)
    .send({ task_id: taskId, entry_date: date, duration_seconds: seconds });
const project = async (name: string, color?: string) =>
  (await request(app).post('/api/v1/projects').set(ALICE_AUTH).send({ name, color })).body.data;
const stats = (query: Record<string, unknown> = { today: DAY }, auth = ALICE_AUTH) =>
  request(app).get('/api/v1/stats').query(query).set(auth);

beforeEach(() => {
  db.reset();
});

describe('GET /api/v1/stats', () => {
  it('returns zeroes for an account with nothing in it', async () => {
    const res = await stats();

    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({
      from: '2026-11-15',
      to: DAY,
      days: 30,
      streak: { current: 0, longest: 0 },
      completion_rate: { done: 0, total: 0, rate: null },
      total_seconds: 0,
      time_by_project: [],
    });
    expect(res.body.data.completed_per_day).toHaveLength(30);
    expect(res.body.data.completed_per_day[0]).toEqual({ date: '2026-11-15', count: 0 });
    expect(res.body.data.completed_per_day[29]).toEqual({ date: DAY, count: 0 });
    expect(res.body.data.completed_per_week).toHaveLength(12);
    expect(res.body.data.completed_per_week[11]).toEqual({ week_start: DAY, count: 0 });
  });

  it('counts completed tasks per day of the period, without subtasks', async () => {
    const parent = await finish(DAY);
    await finish(DAY);
    await finish('2026-12-12');
    await finish('2026-12-01');
    await post({ title: 'Still open' });
    const step = (
      await request(app)
        .post(`/api/v1/tasks/${parent.id}/subtasks`)
        .set(ALICE_AUTH)
        .send({ title: 'Step' })
    ).body.data;
    await complete(step.id);

    const days = (await stats({ today: DAY, days: 7 })).body.data.completed_per_day;

    expect(days).toEqual([
      { date: '2026-12-08', count: 0 },
      { date: '2026-12-09', count: 0 },
      { date: '2026-12-10', count: 0 },
      { date: '2026-12-11', count: 0 },
      { date: '2026-12-12', count: 1 },
      { date: '2026-12-13', count: 0 },
      { date: DAY, count: 2 },
    ]);
  });

  it('counts completed tasks per week, Monday to Sunday', async () => {
    await finish(DAY);
    await finish('2026-12-13');
    await finish('2026-12-07');
    await finish('2026-09-28');
    // Before the first of the 12 weeks.
    await finish('2026-09-27');

    const weeks = (await stats()).body.data.completed_per_week;

    expect(weeks[0]).toEqual({ week_start: '2026-09-28', count: 1 });
    expect(weeks[10]).toEqual({ week_start: '2026-12-07', count: 2 });
    expect(weeks[11]).toEqual({ week_start: DAY, count: 1 });
  });

  it('counts the current and the longest streak', async () => {
    for (const date of ['2026-12-12', '2026-12-13', DAY]) await finish(date);
    for (const date of ['2026-11-01', '2026-11-02', '2026-11-03', '2026-11-04']) await finish(date);

    expect((await stats()).body.data.streak).toEqual({ current: 3, longest: 4 });
  });

  it('keeps the streak while nothing is completed yet today, and ends it after a missed day', async () => {
    await finish('2026-12-12');
    await finish('2026-12-13');
    expect((await stats()).body.data.streak).toEqual({ current: 2, longest: 2 });

    expect((await stats({ today: '2026-12-15' })).body.data.streak).toEqual({
      current: 0,
      longest: 2,
    });
  });

  it('gives the share of tasks due in the period that are done', async () => {
    await finish(DAY, { due_date: DAY });
    await finish(DAY, { due_date: '2026-12-10' });
    await post({ title: 'Overdue', due_date: '2026-12-09' });
    await post({ title: 'Due today', due_date: DAY });
    // Outside the period, or without a due date.
    await post({ title: 'Later', due_date: '2026-12-15' });
    await post({ title: 'Long ago', due_date: '2026-10-01' });
    await post({ title: 'Someday' });

    expect((await stats()).body.data.completion_rate).toEqual({ done: 2, total: 4, rate: 0.5 });
  });

  it('totals tracked time per project, with subtasks under their parent and the Inbox last here', async () => {
    const work = await project('Work', '#3b82f6');
    const home = await project('Home', '#22c55e');
    const report = (await post({ title: 'Report', project_id: work.id })).body.data;
    const step = (
      await request(app)
        .post(`/api/v1/tasks/${report.id}/subtasks`)
        .set(ALICE_AUTH)
        .send({ title: 'Outline' })
    ).body.data;
    const laundry = (await post({ title: 'Laundry', project_id: home.id })).body.data;
    const loose = (await post({ title: 'Loose end' })).body.data;
    await addTime(report.id, 1800);
    await addTime(laundry.id, 1200, '2026-12-01');
    await addTime(loose.id, 300);
    await addTime(loose.id, 999, '2026-10-01');
    // Straight into the table: the subtask's own project is empty.
    db.seed('time_entries', [
      {
        id: 'entry-step',
        user_id: ALICE,
        task_id: step.id,
        entry_date: DAY,
        duration_seconds: 600,
      },
    ]);

    const res = await stats();

    expect(res.body.data.total_seconds).toBe(3900);
    expect(res.body.data.time_by_project).toEqual([
      { project_id: work.id, name: 'Work', color: '#3b82f6', seconds: 2400 },
      { project_id: home.id, name: 'Home', color: '#22c55e', seconds: 1200 },
      { project_id: null, name: 'Inbox', color: '#64748b', seconds: 300 },
    ]);
  });

  it("does not count another user's tasks or time", async () => {
    const theirs = await finish(DAY, { due_date: DAY }, BOB_AUTH);
    await addTime(theirs.id, 600, DAY, BOB_AUTH);

    const res = await stats();

    expect(res.body.data).toMatchObject({
      streak: { current: 0, longest: 0 },
      completion_rate: { done: 0, total: 0, rate: null },
      total_seconds: 0,
    });
    expect((await stats({ today: DAY }, BOB_AUTH)).body.data.streak.current).toBe(1);
  });

  it('reads more completed tasks than fit in one page', async () => {
    db.seed(
      'tasks',
      Array.from({ length: 1001 }, (_, index) => ({
        id: `task-${String(index).padStart(4, '0')}`,
        user_id: ALICE,
        status: 'done',
        parent_id: null,
        completed_on: DAY,
        due_date: null,
      })),
    );

    expect((await stats({ today: DAY, days: 7 })).body.data.completed_per_day[6].count).toBe(1001);
  });

  it('returns 400 for a bad date or period and 401 without a token', async () => {
    expect((await stats({ today: 'today' })).status).toBe(400);
    expect((await stats({})).status).toBe(400);
    expect((await stats({ today: DAY, days: 14 })).status).toBe(400);
    expect((await request(app).get('/api/v1/stats').query({ today: DAY })).status).toBe(401);
  });
});

describe('stats helpers', () => {
  it('ignores completions dated after today in the weekly series', () => {
    const weeks = completedPerWeek(new Map([['2026-12-16', 3]]), DAY);
    expect(weeks[11]).toEqual({ week_start: DAY, count: 0 });
  });

  it('does not count a streak past the start of the look-back', () => {
    const counts = new Map([
      ['2026-12-12', 1],
      ['2026-12-13', 1],
      [DAY, 1],
    ]);
    expect(streaks(counts, '2026-12-13', DAY)).toEqual({ current: 2, longest: 2 });
  });
});
