import { createClient } from '@supabase/supabase-js';
import { describe, expect, it } from 'vitest';
import { createRequestClient, createTokenVerifier } from '../src/lib/supabase';

/**
 * Runs against a real Supabase project (for example the local stack from
 * `npm run db:start`). Skipped unless both variables are set:
 *   TEST_SUPABASE_URL, TEST_SUPABASE_ANON_KEY
 * The project must allow sign-ups without email confirmation.
 */
const url = process.env.TEST_SUPABASE_URL;
const anonKey = process.env.TEST_SUPABASE_ANON_KEY;

describe.skipIf(!url || !anonKey)('row level security with real tokens', () => {
  const env = { SUPABASE_URL: url ?? '', SUPABASE_ANON_KEY: anonKey ?? '' };

  async function signUp(label: string): Promise<{ userId: string; token: string }> {
    const client = createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data, error } = await client.auth.signUp({
      email: `${label}-${Date.now()}-${Math.round(Math.random() * 1e6)}@example.com`,
      password: 'integration-test-password',
    });
    if (error || !data.session || !data.user) {
      throw new Error(`Sign-up failed: ${error?.message ?? 'no session returned'}`);
    }
    return { userId: data.user.id, token: data.session.access_token };
  }

  it('verifies real tokens and rejects forged ones', async () => {
    const verify = createTokenVerifier(env);
    const alice = await signUp('alice');

    expect(await verify(alice.token)).toEqual({ userId: alice.userId });
    expect(await verify(`${alice.token.slice(0, -6)}AAAAAA`)).toBeNull();
    expect(await verify('not-a-jwt')).toBeNull();
  });

  it("stops one user from reading or changing another user's rows", async () => {
    const alice = await signUp('alice');
    const bob = await signUp('bob');
    const asAlice = createRequestClient(env, alice.token);
    const asBob = createRequestClient(env, bob.token);

    const created = await asAlice.from('tasks').insert({ title: 'Private' }).select().single();
    expect(created.error).toBeNull();
    expect(created.data?.user_id).toBe(alice.userId);
    const taskId: string = created.data?.id;

    expect((await asBob.from('tasks').select().eq('id', taskId)).data).toEqual([]);
    expect(
      (await asBob.from('tasks').update({ title: 'Hacked' }).eq('id', taskId).select()).data,
    ).toEqual([]);
    expect((await asBob.from('tasks').delete().eq('id', taskId).select()).data).toEqual([]);

    const forged = await asBob.from('tasks').insert({ title: 'Forged', user_id: alice.userId });
    expect(forged.error?.code).toBe('42501');

    const still = await asAlice.from('tasks').select('title').eq('id', taskId).single();
    expect(still.data).toEqual({ title: 'Private' });
  });
});
