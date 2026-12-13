import { beforeEach, describe, expect, it } from 'vitest';
import { createFakeSupabase, FakeDatabase } from './helpers/fakeSupabase';

const alice = 'user-alice';
const bob = 'user-bob';
const db = new FakeDatabase();

beforeEach(() => {
  db.reset();
});

describe('fake Supabase client', () => {
  it('inserts rows for the current user and returns them', async () => {
    const client = createFakeSupabase(db, alice);

    const { data, error } = await client.from('tasks').insert({ title: 'One' }).select().single();

    expect(error).toBeNull();
    expect(data).toMatchObject({ title: 'One', user_id: alice });
    expect(data?.id).toEqual(expect.any(String));
  });

  it('filters, orders and limits', async () => {
    const client = createFakeSupabase(db, alice);
    await client.from('tasks').insert([
      { title: 'B', status: 'todo', position: 2 },
      { title: 'A', status: 'todo', position: 1 },
      { title: 'C', status: 'done', position: 3 },
    ]);

    const { data } = await client
      .from('tasks')
      .select()
      .eq('status', 'todo')
      .order('position')
      .limit(1);

    expect(data).toHaveLength(1);
    expect(data).toMatchObject([{ title: 'A' }]);
  });

  it('updates and deletes matching rows', async () => {
    const client = createFakeSupabase(db, alice);
    const created = await client.from('tasks').insert({ title: 'Old' }).select().single();
    const id = created.data?.id;

    const updated = await client
      .from('tasks')
      .update({ title: 'New' })
      .eq('id', id)
      .select()
      .single();
    expect(updated.data).toMatchObject({ title: 'New' });

    await client.from('tasks').delete().eq('id', id);
    const remaining = await client.from('tasks').select();
    expect(remaining.data).toEqual([]);
  });

  it("hides and protects other users' rows", async () => {
    db.seed('tasks', [{ id: 'task-bob', title: "Bob's", user_id: bob }]);
    const client = createFakeSupabase(db, alice);

    expect((await client.from('tasks').select()).data).toEqual([]);

    await client.from('tasks').update({ title: 'Hacked' }).eq('id', 'task-bob');
    await client.from('tasks').delete().eq('id', 'task-bob');
    expect(db.table('tasks')).toMatchObject([{ id: 'task-bob', title: "Bob's" }]);

    const forged = await client.from('tasks').insert({ title: 'Forged', user_id: bob });
    expect(forged.error?.code).toBe('42501');
  });

  it('errors from single() when no row matches, but not from maybeSingle()', async () => {
    const client = createFakeSupabase(db, alice);

    expect((await client.from('tasks').select().eq('id', 'missing').single()).error?.code).toBe(
      'PGRST116',
    );
    expect(await client.from('tasks').select().eq('id', 'missing').maybeSingle()).toEqual({
      data: null,
      error: null,
    });
  });
});
