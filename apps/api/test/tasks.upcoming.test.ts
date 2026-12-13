import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { addDays } from '../src/lib/dates';
import { ALICE_AUTH, createTasksTestApp } from './helpers/tasksApp';

const { app, db } = createTasksTestApp();

async function add(body: Record<string, unknown>) {
  return (await request(app).post('/api/v1/tasks').set(ALICE_AUTH).send(body)).body.data;
}

beforeEach(() => {
  db.reset();
});

describe('addDays', () => {
  it('crosses month and year ends', () => {
    expect(addDays('2026-12-13', 6)).toBe('2026-12-19');
    expect(addDays('2026-12-28', 6)).toBe('2027-01-03');
    expect(addDays('2028-02-27', 2)).toBe('2028-02-29');
  });
});

describe('GET /api/v1/tasks?view=upcoming', () => {
  it('returns open tasks due in the seven days starting today', async () => {
    await add({ title: 'Yesterday', due_date: '2026-12-12' });
    await add({ title: 'Today', due_date: '2026-12-13' });
    await add({ title: 'Day 7', due_date: '2026-12-19' });
    await add({ title: 'Day 8', due_date: '2026-12-20' });
    await add({ title: 'No date' });
    const done = await add({ title: 'Done', due_date: '2026-12-14' });
    await request(app)
      .patch(`/api/v1/tasks/${done.id}/complete`)
      .set(ALICE_AUTH)
      .send({ completed: true, today: '2026-12-13' });

    const res = await request(app)
      .get('/api/v1/tasks?view=upcoming&today=2026-12-13')
      .set(ALICE_AUTH);

    expect(res.status).toBe(200);
    expect(res.body.data.map((task: { title: string }) => task.title)).toEqual(['Today', 'Day 7']);
  });

  it('sorts by day, then priority, then due time', async () => {
    await add({ title: 'Mon P4', due_date: '2026-12-14' });
    await add({ title: 'Mon P1 late', due_date: '2026-12-14', due_time: '16:00', priority: 1 });
    await add({ title: 'Mon P1 early', due_date: '2026-12-14', due_time: '09:00', priority: 1 });
    await add({ title: 'Sun P3', due_date: '2026-12-13', priority: 3 });

    const res = await request(app)
      .get('/api/v1/tasks?view=upcoming&today=2026-12-13')
      .set(ALICE_AUTH);

    expect(res.body.data.map((task: { title: string }) => task.title)).toEqual([
      'Sun P3',
      'Mon P1 early',
      'Mon P1 late',
      'Mon P4',
    ]);
  });

  it('returns 400 without today', async () => {
    expect((await request(app).get('/api/v1/tasks?view=upcoming').set(ALICE_AUTH)).status).toBe(
      400,
    );
  });
});
