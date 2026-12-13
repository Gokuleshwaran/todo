import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { ALICE, ALICE_AUTH, createTasksTestApp } from './helpers/tasksApp';

const { app, db } = createTasksTestApp();

/** Seeds finished tasks with known completion times, oldest first. */
function seedCompleted(count: number) {
  db.seed(
    'tasks',
    Array.from({ length: count }, (_, index) => {
      const day = String(index + 1).padStart(2, '0');
      return {
        id: `00000000-0000-4000-8000-0000000000${day}`,
        user_id: ALICE,
        title: `Done ${index + 1}`,
        description: null,
        status: 'done',
        priority: 4,
        due_date: null,
        due_time: null,
        remind_at: null,
        reminded_at: null,
        recurrence: null,
        project_id: null,
        parent_id: null,
        position: 0,
        my_day_date: null,
        completed_at: `2026-12-${day}T10:00:00.000Z`,
        completed_on: `2026-12-${day}`,
        created_at: '2026-12-01T08:00:00.000Z',
        updated_at: '2026-12-01T08:00:00.000Z',
      };
    }),
  );
}

const titles = (res: request.Response) =>
  res.body.data.map((task: { title: string }) => task.title);

beforeEach(() => {
  db.reset();
});

describe('GET /api/v1/tasks?view=completed', () => {
  it('lists finished tasks newest first', async () => {
    seedCompleted(3);

    const res = await request(app).get('/api/v1/tasks?view=completed').set(ALICE_AUTH);

    expect(res.status).toBe(200);
    expect(titles(res)).toEqual(['Done 3', 'Done 2', 'Done 1']);
  });

  it('pages with limit and before', async () => {
    seedCompleted(5);

    const first = await request(app).get('/api/v1/tasks?view=completed&limit=2').set(ALICE_AUTH);
    expect(titles(first)).toEqual(['Done 5', 'Done 4']);

    const cursor = encodeURIComponent(first.body.data[1].completed_at);
    const second = await request(app)
      .get(`/api/v1/tasks?view=completed&limit=2&before=${cursor}`)
      .set(ALICE_AUTH);
    expect(titles(second)).toEqual(['Done 3', 'Done 2']);
  });

  it('returns 400 for an invalid limit or cursor', async () => {
    const get = (query: string) =>
      request(app).get(`/api/v1/tasks?view=completed&${query}`).set(ALICE_AUTH);

    expect((await get('limit=0')).status).toBe(400);
    expect((await get('limit=201')).status).toBe(400);
    expect((await get('limit=abc')).status).toBe(400);
    expect((await get('before=yesterday')).status).toBe(400);
  });
});
