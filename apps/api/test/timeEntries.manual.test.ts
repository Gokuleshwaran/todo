import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { ALICE_AUTH, BOB_AUTH, createTasksTestApp } from './helpers/tasksApp';

const { app, db } = createTasksTestApp();
const TODAY = '2026-12-14';
const MISSING = '99999999-9999-4999-8999-999999999999';

const newTask = async (title: string, auth = ALICE_AUTH) =>
  (await request(app).post('/api/v1/tasks').set(auth).send({ title })).body.data;
const add = (body: Record<string, unknown>, auth = ALICE_AUTH) =>
  request(app).post('/api/v1/time-entries').set(auth).send(body);
const edit = (id: string, body: Record<string, unknown>, auth = ALICE_AUTH) =>
  request(app).patch(`/api/v1/time-entries/${id}`).set(auth).send(body);
const remove = (id: string, auth = ALICE_AUTH) =>
  request(app).delete(`/api/v1/time-entries/${id}`).set(auth);
const trackedOn = async (taskId: string) =>
  (await request(app).get(`/api/v1/tasks/${taskId}`).set(ALICE_AUTH)).body.data.tracked_seconds;

beforeEach(() => {
  db.reset();
});

describe('POST /api/v1/time-entries', () => {
  it('adds a manual entry and the task total includes it', async () => {
    const task = await newTask('Report');

    const res = await add({ task_id: task.id, entry_date: '2026-12-12', duration_seconds: 5400 });

    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({
      task_id: task.id,
      kind: 'manual',
      entry_date: '2026-12-12',
      duration_seconds: 5400,
    });
    expect(res.body.data.ended_at).toEqual(expect.any(String));
    expect(await trackedOn(task.id)).toBe(5400);

    const listed = await request(app)
      .get(`/api/v1/time-entries?task_id=${task.id}`)
      .set(ALICE_AUTH);
    expect(listed.body.data).toMatchObject([{ kind: 'manual', duration_seconds: 5400 }]);
  });

  it('returns 400 for a duration of 0 or more than 24 hours, and for a bad date', async () => {
    const task = await newTask('Report');
    const body = { task_id: task.id, entry_date: TODAY };

    expect((await add({ ...body, duration_seconds: 0 })).status).toBe(400);
    expect((await add({ ...body, duration_seconds: 86_401 })).status).toBe(400);
    expect((await add({ ...body, duration_seconds: 86_400 })).status).toBe(201);
    expect((await add({ ...body, duration_seconds: 90.5 })).status).toBe(400);
    expect((await add({ ...body, entry_date: '14/12/2026', duration_seconds: 60 })).status).toBe(
      400,
    );
  });

  it("returns 404 for another user's task", async () => {
    const theirs = await newTask('Theirs', BOB_AUTH);

    const res = await add({ task_id: theirs.id, entry_date: TODAY, duration_seconds: 60 });

    expect(res.status).toBe(404);
    expect(db.table('time_entries')).toHaveLength(0);
  });
});

describe('PATCH /api/v1/time-entries/:id', () => {
  it('changes the date and duration', async () => {
    const task = await newTask('Report');
    const entry = (await add({ task_id: task.id, entry_date: TODAY, duration_seconds: 600 })).body
      .data;

    const res = await edit(entry.id, { entry_date: '2026-12-13', duration_seconds: 1200 });

    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ entry_date: '2026-12-13', duration_seconds: 1200 });
    const length = Date.parse(res.body.data.ended_at) - Date.parse(res.body.data.started_at);
    expect(length).toBe(1_200_000);
    expect(await trackedOn(task.id)).toBe(1200);
  });

  it('corrects a tracked entry, keeping its start', async () => {
    const task = await newTask('Report');
    await request(app)
      .post('/api/v1/time-entries/start')
      .set(ALICE_AUTH)
      .send({ task_id: task.id, today: TODAY });
    const stopped = (await request(app).post('/api/v1/time-entries/stop').set(ALICE_AUTH)).body
      .data;

    const res = await edit(stopped.id, { duration_seconds: 900 });

    expect(res.body.data).toMatchObject({ kind: 'timer', duration_seconds: 900 });
    expect(Date.parse(res.body.data.started_at)).toBe(Date.parse(stopped.started_at));
  });

  it('returns 409 for a running timer, 400 for a bad body and 404 for a missing or foreign entry', async () => {
    const task = await newTask('Report');
    const running = (
      await request(app)
        .post('/api/v1/time-entries/start')
        .set(ALICE_AUTH)
        .send({ task_id: task.id, today: TODAY })
    ).body.data;
    expect((await edit(running.id, { duration_seconds: 60 })).status).toBe(409);
    await request(app).post('/api/v1/time-entries/stop').set(ALICE_AUTH);

    const entry = (await add({ task_id: task.id, entry_date: TODAY, duration_seconds: 600 })).body
      .data;
    expect((await edit(entry.id, {})).status).toBe(400);
    expect((await edit(entry.id, { duration_seconds: 0 })).status).toBe(400);
    expect((await edit(MISSING, { duration_seconds: 60 })).status).toBe(404);
    expect((await edit(entry.id, { duration_seconds: 60 }, BOB_AUTH)).status).toBe(404);
  });
});

describe('DELETE /api/v1/time-entries/:id', () => {
  it('deletes the entry and the task total drops', async () => {
    const task = await newTask('Report');
    const keep = { task_id: task.id, entry_date: TODAY, duration_seconds: 300 };
    await add(keep);
    const entry = (await add({ ...keep, duration_seconds: 600 })).body.data;

    const res = await remove(entry.id);

    expect(res.status).toBe(204);
    expect(await trackedOn(task.id)).toBe(300);
  });

  it("returns 404 for a missing entry and for another user's", async () => {
    const task = await newTask('Report');
    const entry = (await add({ task_id: task.id, entry_date: TODAY, duration_seconds: 600 })).body
      .data;

    expect((await remove(MISSING)).status).toBe(404);
    expect((await remove(entry.id, BOB_AUTH)).status).toBe(404);
    expect((await remove('abc')).status).toBe(400);
    expect(db.table('time_entries')).toHaveLength(1);
  });
});
