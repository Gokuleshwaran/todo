import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { heatmap, patterns, streaks } from '../src/services/stats';
import { ALICE, ALICE_AUTH, BOB, BOB_AUTH, createTasksTestApp } from './helpers/tasksApp';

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
    expect(res.body.data.focus).toEqual({ sessions: 0, seconds: 0 });
    expect(res.body.data.previous).toEqual({
      from: '2026-12-01',
      to: '2026-12-07',
      completed: 0,
      completion_rate: { done: 0, total: 0, rate: null },
      tracked_seconds: 0,
      focus_sessions: 0,
    });
    expect(res.body.data.heatmap).toHaveLength(126);
    expect(res.body.data.heatmap[0]).toEqual({ date: '2026-08-11', completed: 0 });
    expect(res.body.data.heatmap[125]).toEqual({ date: DAY, completed: 0 });
    expect(res.body.data.patterns).toEqual({
      from: '2026-09-16',
      to: DAY,
      by_weekday: [0, 0, 0, 0, 0, 0, 0],
      by_hour: Array.from({ length: 24 }, () => 0),
    });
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

  it('fills the heatmap with the completions of the last 126 days', async () => {
    await finish(DAY);
    await finish(DAY);
    await finish('2026-08-11');
    // The day before the heatmap starts.
    await finish('2026-08-10');

    const days = (await stats(WEEK)).body.data.heatmap;

    expect(days[0]).toEqual({ date: '2026-08-11', completed: 1 });
    expect(days[125]).toEqual({ date: DAY, completed: 2 });
    expect(days.reduce((sum: number, day: { completed: number }) => sum + day.completed, 0)).toBe(
      3,
    );
  });

  it('gives the same numbers for the range of equal length just before', async () => {
    // Range: 8–14 Dec. Previous: 1–7 Dec.
    await finish('2026-12-10');
    const before = await finish('2026-12-07');
    await finish('2026-12-01');
    await finish('2026-11-30');
    await post({ title: 'Due before, open', due_date: '2026-12-03' });
    await finish('2026-12-04', { due_date: '2026-12-04' });
    await post({ title: 'Due in range, open', due_date: '2026-12-09' });
    await addTime(before.id, 600, '2026-12-07');
    await addTime(before.id, 300, '2026-12-01');
    await addTime(before.id, 999, '2026-11-30');
    await addTime(before.id, 120, '2026-12-08');

    const data = (await stats(WEEK)).body.data;

    expect(data.previous).toEqual({
      from: '2026-12-01',
      to: '2026-12-07',
      completed: 3,
      completion_rate: { done: 1, total: 2, rate: 0.5 },
      tracked_seconds: 900,
      focus_sessions: 0,
    });
    expect(data.summary.completed_in_range).toBe(1);
    expect(data.summary.completion_rate).toEqual({ done: 0, total: 1, rate: 0 });
    expect(data.summary.tracked_seconds).toBe(120);
    // Time from before the range stays out of the per-project numbers.
    expect(data.per_project.map((row: { tracked_seconds: number }) => row.tracked_seconds)).toEqual(
      [120],
    );
  });

  it('counts only full Pomodoro sessions as sessions, but all focus time', async () => {
    const task = (await post({ title: 'Focus' })).body.data;
    const entry = (id: string, date: string, duration: number, kind = 'pomodoro') => ({
      id,
      user_id: ALICE,
      task_id: task.id,
      entry_date: date,
      started_at: `${date}T09:00:00.000Z`,
      ended_at: `${date}T10:00:00.000Z`,
      duration_seconds: duration,
      kind,
      planned_seconds: kind === 'pomodoro' ? 1500 : null,
    });
    db.seed('time_entries', [
      entry('e1', DAY, 1500),
      entry('e2', DAY, 1500),
      entry('e3', '2026-12-12', 600),
      entry('e4', DAY, 3000, 'timer'),
      entry('e5', '2026-12-05', 1500),
    ]);

    const data = (await stats(WEEK)).body.data;

    expect(data.focus).toEqual({ sessions: 2, seconds: 3600 });
    expect(data.previous.focus_sessions).toBe(1);
    expect(data.summary.tracked_seconds).toBe(6600);
  });

  it('groups completions by weekday and by hour in the time zone asked for', async () => {
    const done = (id: string, on: string, at: string | null, userId = ALICE) => ({
      id,
      user_id: userId,
      title: id,
      status: 'done',
      parent_id: null,
      project_id: null,
      due_date: null,
      completed_on: on,
      completed_at: at,
    });
    db.seed('tasks', [
      // A Monday, 20:45 UTC: already 02:15 on Tuesday in Kolkata, where the user's day is the 14th.
      done('t1', DAY, '2026-12-14T20:45:00.000Z'),
      done('t2', DAY, '2026-12-14T03:10:00.000Z'),
      // A Sunday.
      done('t3', '2026-12-13', '2026-12-13T03:40:00.000Z'),
      // The first day of the 90, and the day before it.
      done('t4', '2026-09-16', '2026-09-16T10:00:00.000Z'),
      done('t5', '2026-09-15', '2026-09-15T10:00:00.000Z'),
      done('t6', DAY, '2026-12-14T03:00:00.000Z', BOB),
    ]);

    const utc = (await stats(WEEK)).body.data.patterns;
    const kolkata = (await stats({ ...WEEK, tz: 'Asia/Kolkata' })).body.data.patterns;

    // Monday first: two on Monday, one on Wednesday (16 Sep), one on Sunday.
    expect(utc.by_weekday).toEqual([2, 0, 1, 0, 0, 0, 1]);
    expect(kolkata.by_weekday).toEqual(utc.by_weekday);
    expect(utc.by_hour[20]).toBe(1);
    expect(utc.by_hour[3]).toBe(2);
    expect(utc.by_hour[10]).toBe(1);
    expect(kolkata.by_hour[2]).toBe(1);
    expect(kolkata.by_hour[8]).toBe(1);
    expect(kolkata.by_hour[9]).toBe(1);
    expect(kolkata.by_hour[15]).toBe(1);
    expect(kolkata.by_hour.reduce((sum: number, value: number) => sum + value, 0)).toBe(4);
  });

  it('returns 400 for a time zone that does not exist', async () => {
    const res = await stats({ ...WEEK, tz: 'Mars/Olympus' });

    expect(res.status).toBe(400);
    expect(res.body.error.details[0].path).toBe('query.tz');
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
  it('leaves completions dated after today out of the heatmap', () => {
    const days = heatmap(new Map([['2026-12-16', 3]]), DAY);
    expect(days).toHaveLength(126);
    expect(days.every((day) => day.completed === 0)).toBe(true);
  });

  it('counts a task without a completion time by weekday only', () => {
    const result = patterns([{ completed_on: DAY, completed_at: null }], DAY);
    expect(result.by_weekday[0]).toBe(1);
    expect(result.by_hour.every((value) => value === 0)).toBe(true);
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
