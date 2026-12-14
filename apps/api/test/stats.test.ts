import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { perWeek, streaks } from '../src/services/stats';
import { ALICE, ALICE_AUTH, BOB_AUTH, createTasksTestApp } from './helpers/tasksApp';

const { app, db } = createTasksTestApp();
/** A Monday. */
const DAY = '2026-12-14';
const WEEK = { from: '2026-12-08', to: DAY, today: DAY };
const MONTH = { from: '2026-11-15', to: DAY, today: DAY };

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
const subtask = async (parentId: string, title: string) =>
  (await request(app).post(`/api/v1/tasks/${parentId}/subtasks`).set(ALICE_AUTH).send({ title }))
    .body.data;
const addTime = (taskId: string, seconds: number, date = DAY, auth = ALICE_AUTH) =>
  request(app)
    .post('/api/v1/time-entries')
    .set(auth)
    .send({ task_id: taskId, entry_date: date, duration_seconds: seconds });
const project = async (name: string, color?: string) =>
  (await request(app).post('/api/v1/projects').set(ALICE_AUTH).send({ name, color })).body.data;
const stats = (query: Record<string, unknown> = MONTH, auth = ALICE_AUTH) =>
  request(app).get('/api/v1/stats').query(query).set(auth);

beforeEach(() => {
  db.reset();
});

describe('GET /api/v1/stats', () => {
  it('returns zeroes, with every day of the range, for an account with nothing in it', async () => {
    const res = await stats(WEEK);

    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({
      from: '2026-12-08',
      to: DAY,
      summary: {
        completed_in_range: 0,
        completed_today: 0,
        open: 0,
        overdue: 0,
        streak_days: 0,
        longest_streak: 0,
        completion_rate: { done: 0, total: 0, rate: null },
        tracked_seconds: 0,
      },
      per_project: [],
    });
    expect(res.body.data.per_day).toHaveLength(7);
    expect(res.body.data.per_day[0]).toEqual({
      date: '2026-12-08',
      completed: 0,
      tracked_seconds: 0,
    });
    expect(res.body.data.per_day[6]).toEqual({ date: DAY, completed: 0, tracked_seconds: 0 });
    expect(res.body.data.per_week).toHaveLength(12);
    expect(res.body.data.per_week[11]).toEqual({ week_start: DAY, completed: 0 });
  });

  it('counts completed tasks and tracked time per day, without subtasks', async () => {
    const parent = await finish(DAY);
    await finish(DAY);
    const earlier = await finish('2026-12-12');
    await finish('2026-12-01');
    await post({ title: 'Still open' });
    await complete((await subtask(parent.id, 'Step')).id);
    await addTime(parent.id, 600);
    await addTime(earlier.id, 300);
    await addTime(earlier.id, 900, '2026-12-12');
    await addTime(earlier.id, 999, '2026-12-01');

    const res = await stats(WEEK);

    expect(res.body.data.per_day).toEqual([
      { date: '2026-12-08', completed: 0, tracked_seconds: 0 },
      { date: '2026-12-09', completed: 0, tracked_seconds: 0 },
      { date: '2026-12-10', completed: 0, tracked_seconds: 0 },
      { date: '2026-12-11', completed: 0, tracked_seconds: 0 },
      { date: '2026-12-12', completed: 1, tracked_seconds: 900 },
      { date: '2026-12-13', completed: 0, tracked_seconds: 0 },
      { date: DAY, completed: 2, tracked_seconds: 900 },
    ]);
    expect(res.body.data.summary).toMatchObject({
      completed_in_range: 3,
      completed_today: 2,
      tracked_seconds: 1800,
    });
  });

  it('counts today, open and overdue from `today`, whatever the range', async () => {
    await finish(DAY);
    await post({ title: 'No date' });
    await post({ title: 'Due today', due_date: DAY });
    await post({ title: 'Later', due_date: '2026-12-20' });
    await post({ title: 'Overdue', due_date: '2026-12-13' });
    await post({ title: 'Long overdue', due_date: '2026-10-01' });
    const started = (await post({ title: 'Started', due_date: '2026-12-10' })).body.data;
    await request(app)
      .patch(`/api/v1/tasks/${started.id}`)
      .set(ALICE_AUTH)
      .send({ status: 'in_progress' });
    await subtask(started.id, 'Open step');

    const range = { from: '2026-11-01', to: '2026-11-30', today: DAY };
    expect((await stats(range)).body.data.summary).toMatchObject({
      completed_in_range: 0,
      completed_today: 1,
      open: 6,
      overdue: 3,
    });
  });

  it('counts completed tasks per week, Monday to Sunday', async () => {
    await finish(DAY);
    await finish('2026-12-13');
    await finish('2026-12-07');
    await finish('2026-09-28');
    // Before the first of the 12 weeks.
    await finish('2026-09-27');

    const weeks = (await stats(WEEK)).body.data.per_week;

    expect(weeks[0]).toEqual({ week_start: '2026-09-28', completed: 1 });
    expect(weeks[10]).toEqual({ week_start: '2026-12-07', completed: 2 });
    expect(weeks[11]).toEqual({ week_start: DAY, completed: 1 });
  });

  it('counts the current and the longest streak', async () => {
    for (const date of ['2026-12-12', '2026-12-13', DAY]) await finish(date);
    for (const date of ['2026-11-01', '2026-11-02', '2026-11-03', '2026-11-04']) await finish(date);

    expect((await stats(WEEK)).body.data.summary).toMatchObject({
      streak_days: 3,
      longest_streak: 4,
    });
  });

  it('keeps a streak that ends yesterday, and ends it after a missed day', async () => {
    await finish('2026-12-12');
    await finish('2026-12-13');
    expect((await stats(WEEK)).body.data.summary).toMatchObject({
      streak_days: 2,
      longest_streak: 2,
    });

    const nextDay = { from: '2026-12-09', to: '2026-12-15', today: '2026-12-15' };
    expect((await stats(nextDay)).body.data.summary).toMatchObject({
      streak_days: 0,
      longest_streak: 2,
    });
  });

  it('gives the share of tasks due in the range that are done', async () => {
    await finish(DAY, { due_date: DAY });
    await finish(DAY, { due_date: '2026-12-10' });
    await post({ title: 'Overdue', due_date: '2026-12-09' });
    await post({ title: 'Due today', due_date: DAY });
    // Outside the range, or without a due date.
    await post({ title: 'Later', due_date: '2026-12-15' });
    await post({ title: 'Long ago', due_date: '2026-10-01' });
    await post({ title: 'Someday' });

    expect((await stats()).body.data.summary.completion_rate).toEqual({
      done: 2,
      total: 4,
      rate: 0.5,
    });
  });

  it('totals completed tasks and time per project, subtasks under their parent', async () => {
    const work = await project('Work', '#3b82f6');
    const home = await project('Home', '#22c55e');
    const idle = await project('Idle', '#ec4899');
    const report = (await post({ title: 'Report', project_id: work.id })).body.data;
    const step = await subtask(report.id, 'Outline');
    const laundry = await finish('2026-12-01', { project_id: home.id });
    await finish(DAY, { project_id: home.id });
    await finish('2026-10-01', { project_id: idle.id });
    const loose = await finish(DAY);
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

    expect(res.body.data.summary.tracked_seconds).toBe(3900);
    expect(res.body.data.per_project).toEqual([
      { project_id: work.id, name: 'Work', color: '#3b82f6', completed: 0, tracked_seconds: 2400 },
      { project_id: home.id, name: 'Home', color: '#22c55e', completed: 2, tracked_seconds: 1200 },
      {
        project_id: null,
        name: 'No project',
        color: '#64748b',
        completed: 1,
        tracked_seconds: 300,
      },
    ]);
  });

  it("does not count another user's tasks or time", async () => {
    const theirs = await finish(DAY, { due_date: DAY }, BOB_AUTH);
    await addTime(theirs.id, 600, DAY, BOB_AUTH);
    await post({ title: 'Theirs, open', due_date: '2026-12-01' }, BOB_AUTH);

    expect((await stats()).body.data.summary).toEqual({
      completed_in_range: 0,
      completed_today: 0,
      open: 0,
      overdue: 0,
      streak_days: 0,
      longest_streak: 0,
      completion_rate: { done: 0, total: 0, rate: null },
      tracked_seconds: 0,
    });
    expect((await stats(MONTH, BOB_AUTH)).body.data.summary).toMatchObject({
      streak_days: 1,
      open: 1,
      overdue: 1,
    });
  });

  it('reads more completed tasks than fit in one page', async () => {
    db.seed(
      'tasks',
      Array.from({ length: 1001 }, (_, index) => ({
        id: `task-${String(index).padStart(4, '0')}`,
        user_id: ALICE,
        status: 'done',
        parent_id: null,
        project_id: null,
        completed_on: DAY,
        due_date: null,
      })),
    );

    expect((await stats(WEEK)).body.data.summary.completed_today).toBe(1001);
  });

  it('accepts a range of 366 days and returns 400 for a longer or reversed one', async () => {
    const year = await stats({ from: '2025-12-14', to: DAY, today: DAY });
    expect(year.status).toBe(200);
    expect(year.body.data.per_day).toHaveLength(366);

    const tooLong = await stats({ from: '2025-12-13', to: DAY, today: DAY });
    expect(tooLong.status).toBe(400);
    expect(tooLong.body.error.code).toBe('validation_error');

    expect((await stats({ from: DAY, to: '2026-12-13', today: DAY })).status).toBe(400);
  });

  it('returns 400 for a missing or malformed date and 401 without a token', async () => {
    expect((await stats({ ...WEEK, today: 'today' })).status).toBe(400);
    expect((await stats({ from: '2026-12-08', to: DAY })).status).toBe(400);
    expect((await stats({ today: DAY })).status).toBe(400);
    expect((await request(app).get('/api/v1/stats').query(WEEK)).status).toBe(401);
  });
});

describe('stats helpers', () => {
  it('ignores completions dated after today in the weekly series', () => {
    const weeks = perWeek(new Map([['2026-12-16', 3]]), DAY);
    expect(weeks[11]).toEqual({ week_start: DAY, completed: 0 });
  });

  it('does not count a streak past the start of the look-back', () => {
    const completed = new Map([
      ['2026-12-12', 1],
      ['2026-12-13', 1],
      [DAY, 1],
    ]);
    expect(streaks(completed, '2026-12-13', DAY)).toEqual({ current: 2, longest: 2 });
  });
});
