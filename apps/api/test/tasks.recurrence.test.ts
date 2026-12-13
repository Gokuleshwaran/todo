import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { anchorRule } from '../src/services/recurrence';
import { ALICE_AUTH, createTasksTestApp } from './helpers/tasksApp';

const { app, db } = createTasksTestApp();

const post = (body: Record<string, unknown>) =>
  request(app).post('/api/v1/tasks').set(ALICE_AUTH).send(body);
const patch = (id: string, body: Record<string, unknown>) =>
  request(app).patch(`/api/v1/tasks/${id}`).set(ALICE_AUTH).send(body);

beforeEach(() => {
  db.reset();
});

describe('anchorRule', () => {
  it('remembers the day of the month for monthly rules only', () => {
    expect(anchorRule({ freq: 'monthly', interval: 1 }, '2026-01-31')).toEqual({
      freq: 'monthly',
      interval: 1,
      month_day: 31,
    });
    expect(anchorRule({ freq: 'weekly', interval: 1, weekdays: [1] }, '2026-01-31')).toEqual({
      freq: 'weekly',
      interval: 1,
      weekdays: [1],
    });
  });
});

describe('repeat rule on tasks', () => {
  it('creates a repeating task', async () => {
    const res = await post({
      title: 'Stand-up',
      due_date: '2026-12-14',
      recurrence: { freq: 'weekly', interval: 2, weekdays: [5, 1, 3] },
    });

    expect(res.status).toBe(201);
    expect(res.body.data.recurrence).toEqual({ freq: 'weekly', interval: 2, weekdays: [1, 3, 5] });
  });

  it('returns 400 for a rule without a due date or an invalid rule', async () => {
    const noDate = await post({ title: 'x', recurrence: { freq: 'daily', interval: 1 } });
    expect(noDate.status).toBe(400);
    expect(noDate.body.error.details).toMatchObject([{ path: 'body.recurrence' }]);

    const bad = await post({
      title: 'x',
      due_date: '2026-12-14',
      recurrence: { freq: 'hourly', interval: 1 },
    });
    expect(bad.status).toBe(400);
  });

  it('sets, changes and removes the rule on an existing task', async () => {
    const task = (await post({ title: 'Report', due_date: '2026-12-31' })).body.data;

    const set = await patch(task.id, { recurrence: { freq: 'monthly', interval: 1 } });
    expect(set.status).toBe(200);
    expect(set.body.data.recurrence).toEqual({ freq: 'monthly', interval: 1, month_day: 31 });

    // Moving the due date moves the day the monthly rule aims for.
    const moved = await patch(task.id, { due_date: '2026-12-10' });
    expect(moved.body.data.recurrence).toEqual({ freq: 'monthly', interval: 1, month_day: 10 });

    const removed = await patch(task.id, { recurrence: null });
    expect(removed.body.data.recurrence).toBeNull();
    expect(removed.body.data.due_date).toBe('2026-12-10');
  });

  it('rejects a rule on a task without a due date, and clearing the date of a repeating task', async () => {
    const plain = (await post({ title: 'No date' })).body.data;
    const set = await patch(plain.id, { recurrence: { freq: 'daily', interval: 1 } });
    expect(set.status).toBe(400);
    expect(set.body.error.details).toMatchObject([{ path: 'body.recurrence' }]);

    const repeating = (
      await post({
        title: 'Daily',
        due_date: '2026-12-14',
        recurrence: { freq: 'daily', interval: 1 },
      })
    ).body.data;
    expect((await patch(repeating.id, { due_date: null })).status).toBe(400);
    // Clearing both together turns it back into a normal task.
    const cleared = await patch(repeating.id, { due_date: null, recurrence: null });
    expect(cleared.body.data).toMatchObject({ due_date: null, recurrence: null });
  });

  it('rejects a rule on a subtask', async () => {
    const parent = (await post({ title: 'Parent', due_date: '2026-12-14' })).body.data;
    const step = (
      await request(app)
        .post(`/api/v1/tasks/${parent.id}/subtasks`)
        .set(ALICE_AUTH)
        .send({ title: 'Step' })
    ).body.data;

    const res = await patch(step.id, { recurrence: { freq: 'daily', interval: 1 } });
    expect(res.status).toBe(400);
  });
});

describe('completing a repeating task', () => {
  const complete = (id: string, completed = true, today = '2026-12-14') =>
    request(app).patch(`/api/v1/tasks/${id}/complete`).set(ALICE_AUTH).send({ completed, today });

  async function openTasks() {
    return (await request(app).get('/api/v1/tasks?view=all').set(ALICE_AUTH)).body.data;
  }

  it('creates the next occurrence with the same details, tags and rule', async () => {
    const project = (
      await request(app).post('/api/v1/projects').set(ALICE_AUTH).send({ name: 'Work' })
    ).body.data;
    const tag = (await request(app).post('/api/v1/tags').set(ALICE_AUTH).send({ name: 'routine' }))
      .body.data;
    const task = (
      await post({
        title: 'Weekly report',
        description: 'Numbers first',
        priority: 2,
        project_id: project.id,
        tag_ids: [tag.id],
        due_date: '2026-12-14',
        due_time: '09:30',
        recurrence: { freq: 'weekly', interval: 1 },
      })
    ).body.data;

    const res = await complete(task.id);

    expect(res.status).toBe(200);
    // The finished task keeps its history but no longer repeats.
    expect(res.body.data).toMatchObject({
      id: task.id,
      status: 'done',
      completed_on: '2026-12-14',
      due_date: '2026-12-14',
      recurrence: null,
    });

    const open = await openTasks();
    expect(open).toHaveLength(1);
    expect(open[0].id).not.toBe(task.id);
    expect(open[0]).toMatchObject({
      title: 'Weekly report',
      description: 'Numbers first',
      priority: 2,
      project_id: project.id,
      tag_ids: [tag.id],
      due_date: '2026-12-21',
      due_time: '09:30',
      recurrence: { freq: 'weekly', interval: 1 },
      status: 'todo',
      completed_at: null,
    });
  });

  it('copies subtasks to the next occurrence, reset to not done', async () => {
    const task = (
      await post({
        title: 'Clean desk',
        due_date: '2026-12-14',
        recurrence: { freq: 'daily', interval: 1 },
      })
    ).body.data;
    const addStep = async (title: string) =>
      (await request(app).post(`/api/v1/tasks/${task.id}/subtasks`).set(ALICE_AUTH).send({ title }))
        .body.data;
    const first = await addStep('Clear papers');
    await addStep('Wipe surface');
    await complete(first.id);

    await complete(task.id);

    const [next] = await openTasks();
    expect(next.due_date).toBe('2026-12-15');
    expect(next.subtasks).toMatchObject([
      { title: 'Clear papers', status: 'todo' },
      { title: 'Wipe surface', status: 'todo' },
    ]);
    // The finished task still has its own steps as they were.
    const done = (await request(app).get(`/api/v1/tasks/${task.id}`).set(ALICE_AUTH)).body.data;
    expect(done.subtasks).toMatchObject([{ status: 'done' }, { status: 'todo' }]);
  });

  it('puts the next date after today when the task was overdue', async () => {
    const task = (
      await post({
        title: 'Water plants',
        due_date: '2026-12-01',
        recurrence: { freq: 'daily', interval: 3 },
      })
    ).body.data;

    await complete(task.id);

    const [next] = await openTasks();
    expect(next.due_date).toBe('2026-12-16');
  });

  it('reopening and completing again does not create a duplicate', async () => {
    const task = (
      await post({
        title: 'Stand-up',
        due_date: '2026-12-14',
        recurrence: { freq: 'daily', interval: 1 },
      })
    ).body.data;

    await complete(task.id);
    await complete(task.id, false);
    await complete(task.id);

    const all = db.table('tasks').filter((row) => row.title === 'Stand-up');
    expect(all).toHaveLength(2);
    expect(await openTasks()).toHaveLength(1);
  });

  it('a monthly task on the 31st falls back to the end of a shorter month and returns', async () => {
    const task = (
      await post({
        title: 'Invoice',
        due_date: '2027-01-31',
        recurrence: { freq: 'monthly', interval: 1 },
      })
    ).body.data;

    await complete(task.id, true, '2027-01-31');
    const [february] = await openTasks();
    expect(february.due_date).toBe('2027-02-28');

    await complete(february.id, true, '2027-02-28');
    const [march] = await openTasks();
    expect(march.due_date).toBe('2027-03-31');
  });

  it('a task without a rule creates nothing', async () => {
    const task = (await post({ title: 'Once', due_date: '2026-12-14' })).body.data;

    await complete(task.id);

    expect(db.table('tasks')).toHaveLength(1);
  });
});
