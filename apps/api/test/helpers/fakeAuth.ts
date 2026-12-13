import type { SupabaseClient } from '@supabase/supabase-js';
import type { AuthDeps } from '../../src/middleware/auth';
import { createFakeSupabase, type FakeDatabase } from './fakeSupabase';

/**
 * Auth dependencies for route tests: `tokens` maps an access token to a user
 * id, and each request gets a fake Supabase client acting as that user.
 */
export function createFakeAuth(db: FakeDatabase, tokens: Record<string, string>): AuthDeps {
  return {
    verifyToken: async (token) => {
      const userId = tokens[token];
      return userId ? { userId } : null;
    },
    createClient: (token) =>
      createFakeSupabase(db, tokens[token] ?? 'unknown') as unknown as SupabaseClient,
  };
}
