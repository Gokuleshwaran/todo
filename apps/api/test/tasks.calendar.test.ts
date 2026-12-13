import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { ALICE_AUTH, BOB_AUTH, createTasksTestApp } from './helpers/tasksApp';

const { app, db } = createTasksTestApp();

const post = (body: Record<string, unknown>, auth = ALICE_AUTH) =>
  request(app).post('/api/v1/tasks').set(auth).send(body);
const calendar = (from: string, to: string) =>
  request(app).get(`/api/v1/tasks?view=calendar&from=${from}&to=${to}`).set(ALICE_AUTH);

beforeEach(() => {
  db.reset();
});

describe('GET /api/v1/tasks?view=calendar', () => {
  it('returns open and completed tasks due in the range, by day then time', async () => {
    await post({ title: 'Before', due_date: '2026-11-29' });
    await post({ title: 'Late', due_date: '2026-12-14', due_time: '16:00' });
    await post({ title: 'Early', due_date: '2026-12-14', due_time: '09:00' });
    await post({ title: 'Any time', due_date: '2026-12-14' });
    const done = (await post({ title: 'Finished', due_date: '2026-11-30' })).body.data;
    await request(app)
      .patch(`/api/v1/tasks/${done.id}/complete`)
      .set(ALICE_AUTH)
      .send({ completed: true, today: '2026-12-01' });
    await post({ title: 'Last day', due_date: '2027-01-03' });
    await post({ title: 'After', due_date: '2027-01-04' });
    await post({ title: 'No date' });
    await post({ title: "Bob's", due_date: '2026-12-14' }, BOB_AUTH);

    const res = await calendar('2026-11-30', '2027-01-03');

    expect(res.status).toBe(200);
    expect(res.body.data.map((task: { title: string }) => task.title)).toEqual([
      'Finished',
      'Any time',
      'Early',
      'Late',
      'Last day',
    ]);
    expect(res.body.data[0].status).toBe('done');
  });

  it('returns 400 without a range or with the range reversed', async () => {
    const missing = await request(app).get('/api/v1/tasks?view=calendar').set(ALICE_AUTH);
    expect(missing.status).toBe(400);
    expect((await calendar('2026-12-31', '2026-12-01')).status).toBe(400);
  });
});
