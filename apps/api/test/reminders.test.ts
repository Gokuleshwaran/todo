import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { ALICE_AUTH, BOB_AUTH, createTasksTestApp } from './helpers/tasksApp';

const { app, db } = createTasksTestApp();
const NOW = '2026-12-14T10:00:00.000Z';
const BEFORE = '2026-12-14T09:50:00.000Z';
const AFTER = '2026-12-14T10:30:00.000Z';

const newTask = async (title: string, auth = ALICE_AUTH) =>
  (await request(app).post('/api/v1/tasks').set(auth).send({ title })).body.data;
const patch = (id: string, body: Record<string, unknown>, auth = ALICE_AUTH) =>
  request(app).patch(`/api/v1/tasks/${id}`).set(auth).send(body);
const due = (now = NOW, auth = ALICE_AUTH) =>
  request(app)
    .get(`/api/v1/reminders/due?now=${encodeURIComponent(now)}`)
    .set(auth);
const ack = (id: string, auth = ALICE_AUTH) =>
  request(app).post(`/api/v1/reminders/${id}/ack`).set(auth);
const titles = (res: { body: { data: { title: string }[] } }) =>
  res.body.data.map((reminder) => reminder.title);

beforeEach(() => {
  db.reset();
});

describe('remind_at on a task', () => {
  it('sets and removes the reminder', async () => {
    const task = await newTask('Call the bank');

    const set = await patch(task.id, { remind_at: BEFORE });
    expect(set.status).toBe(200);
    expect(set.body.data.remind_at).toBe(BEFORE);

    const removed = await patch(task.id, { remind_at: null });
    expect(removed.body.data.remind_at).toBeNull();
  });

  it('stores a time sent with another offset as the same moment', async () => {
    const task = await newTask('Call the bank');

    const res = await patch(task.id, { remind_at: '2026-12-14T15:20:00+05:30' });

    expect(res.body.data.remind_at).toBe(BEFORE);
  });

  it('returns 400 for a time without a zone or not a time', async () => {
    const task = await newTask('Call the bank');

    expect((await patch(task.id, { remind_at: '2026-12-14T09:50' })).status).toBe(400);
    expect((await patch(task.id, { remind_at: 'soon' })).status).toBe(400);
  });
});

describe('GET /api/v1/reminders/due', () => {
  it('returns reminders whose time has come, oldest first', async () => {
    const early = await newTask('Early');
    const onTime = await newTask('On time');
    const later = await newTask('Later');
    await newTask('No reminder');
    await patch(onTime.id, { remind_at: NOW });
    await patch(early.id, { remind_at: BEFORE, due_date: '2026-12-14', due_time: '10:00' });
    await patch(later.id, { remind_at: AFTER });

    const res = await due();

    expect(res.status).toBe(200);
    expect(titles(res)).toEqual(['Early', 'On time']);
    expect(res.body.data[0]).toMatchObject({
      id: early.id,
      remind_at: BEFORE,
      due_date: '2026-12-14',
    });
    expect(titles(await due(AFTER))).toEqual(['Early', 'On time', 'Later']);
  });

  it("leaves out other users' reminders", async () => {
    const theirs = await newTask('Theirs', BOB_AUTH);
    await patch(theirs.id, { remind_at: BEFORE }, BOB_AUTH);

    expect((await due()).body.data).toEqual([]);
  });

  it('completing the task cancels its reminder', async () => {
    const task = await newTask('Call the bank');
    await patch(task.id, { remind_at: BEFORE });

    const done = await request(app)
      .patch(`/api/v1/tasks/${task.id}/complete`)
      .set(ALICE_AUTH)
      .send({ completed: true, today: '2026-12-14' });

    expect(done.body.data.remind_at).toBeNull();
    expect((await due()).body.data).toEqual([]);
    // Reopening does not bring the old reminder back.
    await request(app)
      .patch(`/api/v1/tasks/${task.id}/complete`)
      .set(ALICE_AUTH)
      .send({ completed: false, today: '2026-12-14' });
    expect((await due()).body.data).toEqual([]);
  });

  it('returns 400 without a valid now and 401 without a token', async () => {
    expect((await request(app).get('/api/v1/reminders/due').set(ALICE_AUTH)).status).toBe(400);
    expect((await due('now')).status).toBe(400);
    expect(
      (await request(app).get(`/api/v1/reminders/due?now=${encodeURIComponent(NOW)}`)).status,
    ).toBe(401);
  });
});

describe('POST /api/v1/reminders/:id/ack', () => {
  it('lets a reminder fire once: the first ack wins, later ones do not', async () => {
    const task = await newTask('Call the bank');
    await patch(task.id, { remind_at: BEFORE });

    const first = await ack(task.id);
    const second = await ack(task.id);

    expect(first.status).toBe(200);
    expect(first.body.data).toEqual({ acknowledged: true });
    expect(second.body.data).toEqual({ acknowledged: false });
    expect((await due()).body.data).toEqual([]);
    const saved = (await request(app).get(`/api/v1/tasks/${task.id}`).set(ALICE_AUTH)).body.data;
    expect(saved.reminded_at).toEqual(expect.any(String));
  });

  it('changing the reminder time arms it again', async () => {
    const task = await newTask('Call the bank');
    await patch(task.id, { remind_at: BEFORE });
    await ack(task.id);

    const changed = await patch(task.id, { remind_at: NOW });

    expect(changed.body.data.reminded_at).toBeNull();
    expect(titles(await due())).toEqual(['Call the bank']);
    expect((await ack(task.id)).body.data).toEqual({ acknowledged: true });
  });

  it("returns 404 for another user's task or a missing one, 400 for a bad id", async () => {
    const theirs = await newTask('Theirs', BOB_AUTH);
    await patch(theirs.id, { remind_at: BEFORE }, BOB_AUTH);

    expect((await ack(theirs.id)).status).toBe(404);
    expect((await ack('99999999-9999-4999-8999-999999999999')).status).toBe(404);
    expect((await ack('abc')).status).toBe(400);
    expect(titles(await due(NOW, BOB_AUTH))).toEqual(['Theirs']);
  });
});
