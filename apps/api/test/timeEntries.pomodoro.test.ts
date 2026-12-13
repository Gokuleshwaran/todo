import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { isCompletedPomodoro } from '@todo/shared';
import { ALICE, ALICE_AUTH, BOB_AUTH, createTasksTestApp } from './helpers/tasksApp';

const { app, db } = createTasksTestApp();
const TODAY = '2026-12-14';
const WORK = 25 * 60;

const newTask = async (title: string, auth = ALICE_AUTH) =>
  (await request(app).post('/api/v1/tasks').set(auth).send({ title })).body.data;
const start = (body: Record<string, unknown>, auth = ALICE_AUTH) =>
  request(app)
    .post('/api/v1/time-entries/start')
    .set(auth)
    .send({ today: TODAY, ...body });
const stop = () => request(app).post('/api/v1/time-entries/stop').set(ALICE_AUTH);
const list = (query: string, auth = ALICE_AUTH) =>
  request(app).get(`/api/v1/time-entries?${query}`).set(auth);

/** A focus session in the database that started `minutes` ago. */
function seedSession(taskId: string, minutes: number, extra: Record<string, unknown> = {}) {
  const now = new Date().toISOString();
  db.seed('time_entries', [
    {
      id: `seed-${db.table('time_entries').length}`,
      user_id: ALICE,
      task_id: taskId,
      started_at: new Date(Date.now() - minutes * 60_000).toISOString(),
      ended_at: null,
      duration_seconds: null,
      entry_date: TODAY,
      kind: 'pomodoro',
      planned_seconds: WORK,
      created_at: now,
      updated_at: now,
      ...extra,
    },
  ]);
}

beforeEach(() => {
  db.reset();
});

describe('focus sessions', () => {
  it('starts a session of kind pomodoro with its planned length', async () => {
    const task = await newTask('Write');

    const res = await start({ task_id: task.id, kind: 'pomodoro', planned_seconds: WORK });

    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({
      kind: 'pomodoro',
      planned_seconds: WORK,
      ended_at: null,
      task_title: 'Write',
    });
  });

  it('returns 400 for a pomodoro without a length, a timer with one, or a length out of range', async () => {
    const task = await newTask('Write');

    expect((await start({ task_id: task.id, kind: 'pomodoro' })).status).toBe(400);
    expect((await start({ task_id: task.id, planned_seconds: WORK })).status).toBe(400);
    expect((await start({ task_id: task.id, kind: 'pomodoro', planned_seconds: 5 })).status).toBe(
      400,
    );
    expect((await start({ task_id: task.id, kind: 'manual' })).status).toBe(400);
  });

  it('a finished session is saved with its planned length, even when the stop comes late', async () => {
    const task = await newTask('Write');
    // The countdown ran out 35 minutes ago; the tab was closed.
    seedSession(task.id, 60);

    const res = await stop();

    expect(res.body.data).toMatchObject({ kind: 'pomodoro', duration_seconds: WORK });
    expect(isCompletedPomodoro(res.body.data)).toBe(true);
    const length = Date.parse(res.body.data.ended_at) - Date.parse(res.body.data.started_at);
    expect(length).toBe(WORK * 1000);
  });

  it('stopping early saves the time actually worked and does not count as completed', async () => {
    const task = await newTask('Write');
    seedSession(task.id, 10);

    const res = await stop();

    expect(res.body.data.duration_seconds).toBeGreaterThanOrEqual(599);
    expect(res.body.data.duration_seconds).toBeLessThanOrEqual(602);
    expect(isCompletedPomodoro(res.body.data)).toBe(false);
  });
});

describe('GET /api/v1/time-entries', () => {
  it("returns a day's entries, from which the completed pomodoros per task are counted", async () => {
    const task = await newTask('Write');
    const other = await newTask('Other');
    const done = { ended_at: new Date().toISOString() };
    seedSession(task.id, 90, { ...done, duration_seconds: WORK });
    seedSession(task.id, 60, { ...done, duration_seconds: WORK });
    seedSession(task.id, 30, { ...done, duration_seconds: 300 });
    seedSession(other.id, 30, { ...done, duration_seconds: WORK });
    seedSession(task.id, 30, { ...done, duration_seconds: WORK, entry_date: '2026-12-13' });

    const res = await list(`date=${TODAY}`);

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(4);
    const completed = res.body.data.filter(
      (entry: { task_id: string }) =>
        entry.task_id === task.id && isCompletedPomodoro(entry as never),
    );
    expect(completed).toHaveLength(2);
  });

  it('filters by task, newest first, and hides other users’ entries', async () => {
    const task = await newTask('Write');
    const other = await newTask('Other');
    const done = { ended_at: new Date().toISOString(), duration_seconds: 60 };
    seedSession(task.id, 90, { ...done, id: 'older' });
    seedSession(task.id, 10, { ...done, id: 'newer' });
    seedSession(other.id, 10, done);

    const res = await list(`task_id=${task.id}`);

    expect(res.body.data.map((entry: { id: string }) => entry.id)).toEqual(['newer', 'older']);
    expect((await list(`task_id=${task.id}`, BOB_AUTH)).body.data).toEqual([]);
  });

  it('returns 400 without a filter or with a bad one', async () => {
    expect((await list('')).status).toBe(400);
    expect((await list('date=yesterday')).status).toBe(400);
    expect((await list('task_id=abc')).status).toBe(400);
  });
});
