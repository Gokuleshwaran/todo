import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { elapsedSeconds } from '../src/services/timeEntries';
import { ALICE, ALICE_AUTH, BOB_AUTH, createTasksTestApp } from './helpers/tasksApp';

const { app, db } = createTasksTestApp();
const TODAY = '2026-12-14';

const newTask = async (title: string, auth = ALICE_AUTH) =>
  (await request(app).post('/api/v1/tasks').set(auth).send({ title })).body.data;
const start = (taskId: unknown, auth = ALICE_AUTH, today: unknown = TODAY) =>
  request(app).post('/api/v1/time-entries/start').set(auth).send({ task_id: taskId, today });
const stop = (auth = ALICE_AUTH) => request(app).post('/api/v1/time-entries/stop').set(auth);
const running = (auth = ALICE_AUTH) => request(app).get('/api/v1/time-entries/running').set(auth);

/** Puts a timer in the database that started `minutes` ago. */
function seedRunning(taskId: string, minutes: number) {
  db.seed('time_entries', [
    {
      id: 'seeded',
      user_id: ALICE,
      task_id: taskId,
      started_at: new Date(Date.now() - minutes * 60_000).toISOString(),
      ended_at: null,
      duration_seconds: null,
      entry_date: TODAY,
      kind: 'timer',
      planned_seconds: null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
  ]);
}

beforeEach(() => {
  db.reset();
});

describe('elapsedSeconds', () => {
  it('counts whole seconds from the start and is never negative', () => {
    expect(elapsedSeconds('2026-12-14T08:00:00Z', new Date('2026-12-14T08:10:30Z'))).toBe(630);
    expect(elapsedSeconds('2026-12-14T08:00:00Z', new Date('2026-12-14T07:59:00Z'))).toBe(0);
  });
});

describe('POST /api/v1/time-entries/start', () => {
  it('starts a timer on a task', async () => {
    const task = await newTask('Write report');

    const res = await start(task.id);

    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({
      task_id: task.id,
      task_title: 'Write report',
      ended_at: null,
      duration_seconds: null,
      entry_date: TODAY,
      kind: 'timer',
    });
    expect(Date.parse(res.body.data.started_at)).toBeLessThanOrEqual(Date.now());
  });

  it('stops the running timer when another one starts', async () => {
    const first = await newTask('First');
    const second = await newTask('Second');
    seedRunning(first.id, 10);

    const res = await start(second.id);

    expect(res.status).toBe(201);
    const entries = db.table('time_entries');
    expect(entries).toHaveLength(2);
    expect(entries.filter((entry) => entry.ended_at === null)).toHaveLength(1);
    const stopped = entries.find((entry) => entry.task_id === first.id);
    expect(stopped?.duration_seconds).toBeGreaterThanOrEqual(599);
    expect(stopped?.duration_seconds).toBeLessThanOrEqual(602);
    expect((await running()).body.data.task_id).toBe(second.id);
  });

  it("returns 404 for another user's task and 400 for a bad body", async () => {
    const theirs = await newTask('Theirs', BOB_AUTH);

    expect((await start(theirs.id)).status).toBe(404);
    expect((await start('not-a-uuid')).status).toBe(400);
    const task = await newTask('Mine');
    expect((await start(task.id, ALICE_AUTH, 'today')).status).toBe(400);
    expect(db.table('time_entries')).toHaveLength(0);
  });
});

describe('GET /api/v1/time-entries/running', () => {
  it('returns the running timer with its start time, so a reload shows the right elapsed time', async () => {
    const task = await newTask('Deep work');
    seedRunning(task.id, 25);

    const res = await running();

    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ id: 'seeded', task_title: 'Deep work', ended_at: null });
    const elapsed = (Date.now() - Date.parse(res.body.data.started_at)) / 1000;
    expect(Math.round(elapsed / 60)).toBe(25);
  });

  it('returns null when nothing is running, and never another user’s timer', async () => {
    const task = await newTask('Mine');
    await start(task.id);

    expect((await running(BOB_AUTH)).body).toEqual({ data: null });
    expect((await request(app).get('/api/v1/time-entries/running')).status).toBe(401);
  });
});

describe('POST /api/v1/time-entries/stop', () => {
  it('saves the time entry and the task shows its total', async () => {
    const task = await newTask('Deep work');
    seedRunning(task.id, 10);

    const res = await stop();

    expect(res.status).toBe(200);
    expect(res.body.data.duration_seconds).toBeGreaterThanOrEqual(599);
    expect(res.body.data.duration_seconds).toBeLessThanOrEqual(602);
    expect(res.body.data.ended_at).toEqual(expect.any(String));
    expect((await running()).body.data).toBeNull();

    const shown = (await request(app).get(`/api/v1/tasks/${task.id}`).set(ALICE_AUTH)).body.data;
    expect(shown.tracked_seconds).toBe(res.body.data.duration_seconds);
    const listed = (await request(app).get('/api/v1/tasks?view=all').set(ALICE_AUTH)).body.data;
    expect(listed[0].tracked_seconds).toBe(res.body.data.duration_seconds);
  });

  it('returns null when no timer is running', async () => {
    expect((await stop()).body).toEqual({ data: null });
  });

  it("does not stop another user's timer", async () => {
    const task = await newTask('Mine');
    await start(task.id);

    await stop(BOB_AUTH);

    expect((await running()).body.data).not.toBeNull();
  });
});

describe('completing a task', () => {
  const complete = (id: string) =>
    request(app)
      .patch(`/api/v1/tasks/${id}/complete`)
      .set(ALICE_AUTH)
      .send({ completed: true, today: TODAY });

  it('stops its running timer', async () => {
    const task = await newTask('Deep work');
    seedRunning(task.id, 5);

    const res = await complete(task.id);

    expect((await running()).body.data).toBeNull();
    expect(res.body.data.tracked_seconds).toBeGreaterThanOrEqual(299);
  });

  it('also when it is completed by moving it to Done on the board', async () => {
    const task = await newTask('Card');
    await start(task.id);

    await request(app)
      .patch(`/api/v1/tasks/${task.id}`)
      .set(ALICE_AUTH)
      .send({ status: 'done', today: TODAY });

    expect((await running()).body.data).toBeNull();
  });

  it('leaves a timer on another task running', async () => {
    const timed = await newTask('Timed');
    const other = await newTask('Other');
    await start(timed.id);

    await complete(other.id);

    expect((await running()).body.data.task_id).toBe(timed.id);
  });
});
