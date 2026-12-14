import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { escapeLike } from '../src/lib/like';
import { ALICE_AUTH, BOB_AUTH, createTasksTestApp } from './helpers/tasksApp';

const { app, db } = createTasksTestApp();

async function post(path: string, body: Record<string, unknown>, auth = ALICE_AUTH) {
  return (await request(app).post(`/api/v1${path}`).set(auth).send(body)).body.data;
}

async function search(query: string, auth = ALICE_AUTH) {
  const res = await request(app).get(`/api/v1/tasks?view=search&${query}`).set(auth);
  return {
    status: res.status,
    titles: (res.body.data ?? []).map((task: { title: string }) => task.title).sort(),
  };
}

let work: { id: string };
let urgent: { id: string };

beforeEach(async () => {
  db.reset();
  work = await post('/projects', { name: 'Work' });
  urgent = await post('/tags', { name: 'urgent' });
  await post('/tasks', {
    title: 'Write Report',
    project_id: work.id,
    priority: 1,
    due_date: '2026-12-15',
    tag_ids: [urgent.id],
  });
  await post('/tasks', { title: 'Report expenses', priority: 2, due_date: '2026-12-20' });
  await post('/tasks', { title: 'Buy milk', tag_ids: [urgent.id] });
  const done = await post('/tasks', { title: 'Old report', project_id: work.id });
  await request(app)
    .patch(`/api/v1/tasks/${done.id}/complete`)
    .set(ALICE_AUTH)
    .send({ completed: true, today: '2026-12-13' });
  await post('/tasks', { title: "Bob's report" }, BOB_AUTH);
});

describe('escapeLike', () => {
  it('escapes %, _ and backslash', () => {
    expect(escapeLike('100%_done\\')).toBe('100\\%\\_done\\\\');
    expect(escapeLike('plain')).toBe('plain');
  });
});

describe('GET /api/v1/tasks filters', () => {
  it('search matches part of the title, ignoring case, across open and done tasks', async () => {
    expect((await search('search=REPORT')).titles).toEqual([
      'Old report',
      'Report expenses',
      'Write Report',
    ]);
  });

  it('treats % and _ in the search text literally', async () => {
    await post('/tasks', { title: '100% done' });
    await post('/tasks', { title: 'snake_case' });

    expect((await search('search=%25')).titles).toEqual(['100% done']);
    expect((await search('search=_')).titles).toEqual(['snake_case']);
  });

  it('filters by project', async () => {
    expect((await search(`project_id=${work.id}`)).titles).toEqual(['Old report', 'Write Report']);
  });

  it('filters by tag', async () => {
    expect((await search(`tag_id=${urgent.id}`)).titles).toEqual(['Buy milk', 'Write Report']);

    const unused = await post('/tags', { name: 'unused' });
    expect((await search(`tag_id=${unused.id}`)).titles).toEqual([]);
  });

  it('filters by priority', async () => {
    expect((await search('priority=2')).titles).toEqual(['Report expenses']);
  });

  it('filters by status', async () => {
    expect((await search('status=done')).titles).toEqual(['Old report']);
    expect((await search('status=todo')).titles).toEqual([
      'Buy milk',
      'Report expenses',
      'Write Report',
    ]);
    // Everything that is not done.
    const open = (await search('status=open')).titles;
    expect(open).not.toContain('Old report');
    expect(open).toEqual(expect.arrayContaining(['Buy milk', 'Report expenses', 'Write Report']));
  });

  it('filters by due-date range', async () => {
    expect((await search('from=2026-12-14&to=2026-12-16')).titles).toEqual(['Write Report']);
    expect((await search('from=2026-12-16')).titles).toEqual(['Report expenses']);
    expect((await search('to=2026-12-16')).titles).toEqual(['Write Report']);
  });

  it('combines filters', async () => {
    const query = `search=report&project_id=${work.id}&tag_id=${urgent.id}&priority=1&status=todo&from=2026-12-01&to=2026-12-31`;
    expect((await search(query)).titles).toEqual(['Write Report']);
    expect((await search(`search=milk&project_id=${work.id}`)).titles).toEqual([]);
  });

  it('filters also narrow another view', async () => {
    const res = await request(app).get('/api/v1/tasks?view=inbox&search=report').set(ALICE_AUTH);
    expect(res.body.data.map((task: { title: string }) => task.title)).toEqual(['Report expenses']);
  });

  it('never returns another user’s tasks', async () => {
    expect((await search('search=report', BOB_AUTH)).titles).toEqual(["Bob's report"]);
  });

  it('returns 400 for invalid filter values', async () => {
    expect((await search('priority=5')).status).toBe(400);
    expect((await search('status=waiting')).status).toBe(400);
    expect((await search('tag_id=abc')).status).toBe(400);
    expect((await search('from=2026-13-01')).status).toBe(400);
    expect((await search('from=2026-12-20&to=2026-12-01')).status).toBe(400);
  });
});
