import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { projectWithCountSchema } from '@todo/shared';
import { ALICE, ALICE_AUTH, BOB_AUTH, createTasksTestApp } from './helpers/tasksApp';

const { app, db } = createTasksTestApp();
const UNKNOWN_ID = '99999999-9999-4999-8999-999999999999';

async function addProject(body: Record<string, unknown>, auth = ALICE_AUTH) {
  return (await request(app).post('/api/v1/projects').set(auth).send(body)).body.data;
}

async function addTask(body: Record<string, unknown>) {
  return (await request(app).post('/api/v1/tasks').set(ALICE_AUTH).send(body)).body.data;
}

beforeEach(() => {
  db.reset();
});

describe('POST /api/v1/projects', () => {
  it('creates a project for the caller with the default colour', async () => {
    const res = await request(app)
      .post('/api/v1/projects')
      .set(ALICE_AUTH)
      .send({ name: ' Work ' });

    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({
      name: 'Work',
      color: '#64748b',
      archived: false,
      user_id: ALICE,
    });
  });

  it('returns 400 for a missing name or a colour outside the palette', async () => {
    const missing = await request(app).post('/api/v1/projects').set(ALICE_AUTH).send({});
    expect(missing.status).toBe(400);
    expect(missing.body.error.details).toMatchObject([{ path: 'body.name' }]);

    const colour = await request(app)
      .post('/api/v1/projects')
      .set(ALICE_AUTH)
      .send({ name: 'Work', color: 'red' });
    expect(colour.status).toBe(400);
  });
});

describe('GET /api/v1/projects', () => {
  it("lists the caller's projects with open-task counts", async () => {
    const work = await addProject({ name: 'Work', color: '#ef4444' });
    await addProject({ name: 'Home' });
    await addProject({ name: "Bob's" }, BOB_AUTH);
    await addTask({ title: 'One', project_id: work.id });
    const done = await addTask({ title: 'Two', project_id: work.id });
    await request(app)
      .patch(`/api/v1/tasks/${done.id}/complete`)
      .set(ALICE_AUTH)
      .send({ completed: true, today: '2026-12-13' });

    const res = await request(app).get('/api/v1/projects').set(ALICE_AUTH);

    expect(res.status).toBe(200);
    expect(projectWithCountSchema.array().safeParse(res.body.data).success).toBe(true);
    expect(
      res.body.data.map((p: { name: string; open_task_count: number }) => [
        p.name,
        p.open_task_count,
      ]),
    ).toEqual([
      ['Work', 1],
      ['Home', 0],
    ]);
  });

  it('hides archived projects unless asked', async () => {
    const old = await addProject({ name: 'Old' });
    await addProject({ name: 'Current' });
    await request(app).patch(`/api/v1/projects/${old.id}`).set(ALICE_AUTH).send({ archived: true });

    const names = async (query: string) =>
      (await request(app).get(`/api/v1/projects${query}`).set(ALICE_AUTH)).body.data.map(
        (p: { name: string }) => p.name,
      );

    expect(await names('')).toEqual(['Current']);
    expect(await names('?include_archived=true')).toEqual(['Old', 'Current']);
  });

  it('returns 400 for an invalid include_archived value', async () => {
    const res = await request(app).get('/api/v1/projects?include_archived=maybe').set(ALICE_AUTH);
    expect(res.status).toBe(400);
  });
});

describe('PATCH /api/v1/projects/:id', () => {
  it('renames and recolours a project', async () => {
    const project = await addProject({ name: 'Work' });

    const res = await request(app)
      .patch(`/api/v1/projects/${project.id}`)
      .set(ALICE_AUTH)
      .send({ name: 'Office', color: '#3b82f6' });

    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ id: project.id, name: 'Office', color: '#3b82f6' });
  });

  it('returns 404 for an unknown id or another user’s project, 400 for an empty body', async () => {
    const project = await addProject({ name: 'Work' });
    const patch = (id: string, auth: typeof ALICE_AUTH, body: Record<string, unknown>) =>
      request(app).patch(`/api/v1/projects/${id}`).set(auth).send(body);

    const unknown = await patch(UNKNOWN_ID, ALICE_AUTH, { name: 'x' });
    expect(unknown.status).toBe(404);
    expect(unknown.body.error.code).toBe('project_not_found');
    expect((await patch(project.id, BOB_AUTH, { name: 'Hacked' })).status).toBe(404);
    expect((await patch(project.id, ALICE_AUTH, {})).status).toBe(400);
    expect(db.table('projects')).toMatchObject([{ name: 'Work' }]);
  });
});

describe('DELETE /api/v1/projects/:id', () => {
  it('deletes the project and returns 204', async () => {
    const project = await addProject({ name: 'Work' });

    const res = await request(app).delete(`/api/v1/projects/${project.id}`).set(ALICE_AUTH);

    expect(res.status).toBe(204);
    expect(db.table('projects')).toHaveLength(0);
  });

  it('returns 404 for an unknown id or another user’s project', async () => {
    const project = await addProject({ name: 'Work' });

    expect(
      (await request(app).delete(`/api/v1/projects/${UNKNOWN_ID}`).set(ALICE_AUTH)).status,
    ).toBe(404);
    expect((await request(app).delete(`/api/v1/projects/${project.id}`).set(BOB_AUTH)).status).toBe(
      404,
    );
    expect(db.table('projects')).toHaveLength(1);
  });
});

describe('project_id on tasks', () => {
  it('returns 400 for an unknown project or another user’s project', async () => {
    const bobs = await addProject({ name: "Bob's" }, BOB_AUTH);

    const created = await request(app)
      .post('/api/v1/tasks')
      .set(ALICE_AUTH)
      .send({ title: 'Sneaky', project_id: bobs.id });
    expect(created.status).toBe(400);
    expect(created.body.error.code).toBe('invalid_reference');
    expect(db.table('tasks')).toHaveLength(0);

    const task = await addTask({ title: 'Mine' });
    const patch = (projectId: string) =>
      request(app)
        .patch(`/api/v1/tasks/${task.id}`)
        .set(ALICE_AUTH)
        .send({ project_id: projectId });
    expect((await patch(bobs.id)).status).toBe(400);
    expect((await patch(UNKNOWN_ID)).status).toBe(400);
    expect(db.table('tasks')).toMatchObject([{ project_id: null }]);
  });

  it('moves a task into a project and back to the Inbox', async () => {
    const work = await addProject({ name: 'Work' });
    const task = await addTask({ title: 'Mine' });
    const patch = (projectId: string | null) =>
      request(app)
        .patch(`/api/v1/tasks/${task.id}`)
        .set(ALICE_AUTH)
        .send({ project_id: projectId });

    expect((await patch(work.id)).body.data.project_id).toBe(work.id);
    expect((await patch(null)).body.data.project_id).toBeNull();
  });
});

describe('GET /api/v1/tasks?view=project', () => {
  it('lists the open tasks of one project', async () => {
    const work = await addProject({ name: 'Work' });
    const home = await addProject({ name: 'Home' });
    await addTask({ title: 'Work task', project_id: work.id });
    await addTask({ title: 'Home task', project_id: home.id });
    await addTask({ title: 'Loose' });

    const res = await request(app)
      .get(`/api/v1/tasks?view=project&project_id=${work.id}`)
      .set(ALICE_AUTH);

    expect(res.body.data.map((task: { title: string }) => task.title)).toEqual(['Work task']);
  });

  it('returns 400 without a project_id', async () => {
    expect((await request(app).get('/api/v1/tasks?view=project').set(ALICE_AUTH)).status).toBe(400);
  });
});
