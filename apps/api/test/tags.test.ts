import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { ALICE, ALICE_AUTH, BOB_AUTH, createTasksTestApp } from './helpers/tasksApp';

const { app, db } = createTasksTestApp();
const UNKNOWN_ID = '99999999-9999-4999-8999-999999999999';

async function addTag(body: Record<string, unknown>, auth = ALICE_AUTH) {
  return (await request(app).post('/api/v1/tags').set(auth).send(body)).body.data;
}

beforeEach(() => {
  db.reset();
});

describe('tags', () => {
  it('creates a tag and lists tags by name', async () => {
    const created = await request(app)
      .post('/api/v1/tags')
      .set(ALICE_AUTH)
      .send({ name: ' urgent ', color: '#ef4444' });
    expect(created.status).toBe(201);
    expect(created.body.data).toMatchObject({ name: 'urgent', color: '#ef4444', user_id: ALICE });

    await addTag({ name: 'meeting' });
    await addTag({ name: "Bob's" }, BOB_AUTH);

    const res = await request(app).get('/api/v1/tags').set(ALICE_AUTH);
    expect(res.status).toBe(200);
    expect(res.body.data.map((tag: { name: string }) => tag.name)).toEqual(['meeting', 'urgent']);
  });

  it('returns 400 for a missing name and 409 for a name that differs only by case', async () => {
    expect((await request(app).post('/api/v1/tags').set(ALICE_AUTH).send({})).status).toBe(400);

    await addTag({ name: 'Urgent' });
    const res = await request(app).post('/api/v1/tags').set(ALICE_AUTH).send({ name: 'urgent' });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('tag_name_taken');

    // Another user can use the same name.
    const bob = await request(app).post('/api/v1/tags').set(BOB_AUTH).send({ name: 'urgent' });
    expect(bob.status).toBe(201);
  });

  it('renames and recolours a tag', async () => {
    const tag = await addTag({ name: 'meeting' });

    const res = await request(app)
      .patch(`/api/v1/tags/${tag.id}`)
      .set(ALICE_AUTH)
      .send({ name: 'Meetings', color: '#3b82f6' });

    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ id: tag.id, name: 'Meetings', color: '#3b82f6' });
  });

  it('lets a tag change the case of its own name but not take another tag’s name', async () => {
    const meeting = await addTag({ name: 'meeting' });
    await addTag({ name: 'urgent' });
    const patch = (body: Record<string, unknown>) =>
      request(app).patch(`/api/v1/tags/${meeting.id}`).set(ALICE_AUTH).send(body);

    expect((await patch({ name: 'Meeting' })).status).toBe(200);
    expect((await patch({ name: 'URGENT' })).status).toBe(409);
  });

  it('returns 404 when updating or deleting an unknown tag or another user’s tag', async () => {
    const tag = await addTag({ name: 'meeting' });

    const unknown = await request(app)
      .patch(`/api/v1/tags/${UNKNOWN_ID}`)
      .set(ALICE_AUTH)
      .send({ name: 'x' });
    expect(unknown.status).toBe(404);
    expect(unknown.body.error.code).toBe('tag_not_found');
    expect(
      (await request(app).patch(`/api/v1/tags/${tag.id}`).set(BOB_AUTH).send({ name: 'x' })).status,
    ).toBe(404);
    expect((await request(app).delete(`/api/v1/tags/${tag.id}`).set(BOB_AUTH)).status).toBe(404);
    expect((await request(app).delete(`/api/v1/tags/${UNKNOWN_ID}`).set(ALICE_AUTH)).status).toBe(
      404,
    );
  });

  it('deletes a tag and returns 204', async () => {
    const tag = await addTag({ name: 'meeting' });

    const res = await request(app).delete(`/api/v1/tags/${tag.id}`).set(ALICE_AUTH);

    expect(res.status).toBe(204);
    expect(db.table('tags')).toHaveLength(0);
  });
});

describe('tags on tasks', () => {
  it('creates a task with tags and returns them on reads', async () => {
    const urgent = await addTag({ name: 'urgent' });
    const meeting = await addTag({ name: 'meeting' });

    const created = await request(app)
      .post('/api/v1/tasks')
      .set(ALICE_AUTH)
      .send({ title: 'Tagged', tag_ids: [urgent.id, meeting.id, urgent.id] });

    expect(created.status).toBe(201);
    expect(created.body.data.tag_ids).toEqual([urgent.id, meeting.id]);

    const list = await request(app).get('/api/v1/tasks?view=inbox').set(ALICE_AUTH);
    expect(list.body.data[0].tag_ids).toEqual([urgent.id, meeting.id]);
    const one = await request(app).get(`/api/v1/tasks/${created.body.data.id}`).set(ALICE_AUTH);
    expect(one.body.data.tag_ids).toEqual([urgent.id, meeting.id]);
  });

  it('a task without tags has an empty tag_ids list', async () => {
    const res = await request(app).post('/api/v1/tasks').set(ALICE_AUTH).send({ title: 'Plain' });
    expect(res.body.data.tag_ids).toEqual([]);
  });

  it('update replaces the tag set and can clear it', async () => {
    const urgent = await addTag({ name: 'urgent' });
    const meeting = await addTag({ name: 'meeting' });
    const task = (
      await request(app)
        .post('/api/v1/tasks')
        .set(ALICE_AUTH)
        .send({ title: 'Tagged', tag_ids: [urgent.id] })
    ).body.data;
    const patch = (body: Record<string, unknown>) =>
      request(app).patch(`/api/v1/tasks/${task.id}`).set(ALICE_AUTH).send(body);

    const replaced = await patch({ tag_ids: [meeting.id] });
    expect(replaced.status).toBe(200);
    expect(replaced.body.data.tag_ids).toEqual([meeting.id]);

    // Other edits leave the tags alone.
    expect((await patch({ title: 'Renamed' })).body.data.tag_ids).toEqual([meeting.id]);

    expect((await patch({ tag_ids: [] })).body.data.tag_ids).toEqual([]);
    expect(db.table('task_tags')).toHaveLength(0);
  });

  it('returns 400 for an unknown tag or another user’s tag, and changes nothing', async () => {
    const bobs = await addTag({ name: "Bob's" }, BOB_AUTH);

    const created = await request(app)
      .post('/api/v1/tasks')
      .set(ALICE_AUTH)
      .send({ title: 'Tagged', tag_ids: [bobs.id] });
    expect(created.status).toBe(400);
    expect(created.body.error.code).toBe('invalid_reference');
    expect(db.table('tasks')).toHaveLength(0);

    const task = (await request(app).post('/api/v1/tasks').set(ALICE_AUTH).send({ title: 'Plain' }))
      .body.data;
    const updated = await request(app)
      .patch(`/api/v1/tasks/${task.id}`)
      .set(ALICE_AUTH)
      .send({ tag_ids: [UNKNOWN_ID] });
    expect(updated.status).toBe(400);
    expect(db.table('task_tags')).toHaveLength(0);
  });
});
