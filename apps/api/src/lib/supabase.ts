import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Env } from '../config/env';
import { HttpError } from './httpError';

type SupabaseEnv = Pick<Env, 'SUPABASE_URL' | 'SUPABASE_ANON_KEY'>;

const STATELESS_AUTH = {
  persistSession: false,
  autoRefreshToken: false,
  detectSessionInUrl: false,
} as const;

/**
 * Supabase client for one request. It uses the anon key plus the caller's
 * access token, so every query runs as that user and Row Level Security
 * applies. The service-role key is never used.
 */
export function createRequestClient(env: SupabaseEnv, token: string): SupabaseClient {
  return createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: STATELESS_AUTH,
  });
}

export interface VerifiedToken {
  userId: string;
}

/** Resolves to the caller's identity, or null when the token is not valid. */
export type VerifyToken = (token: string) => Promise<VerifiedToken | null>;

export function createTokenVerifier(env: SupabaseEnv): VerifyToken {
  const client = createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY, { auth: STATELESS_AUTH });

  return async (token) => {
    let result: Awaited<ReturnType<typeof client.auth.getClaims>>;
    try {
      result = await client.auth.getClaims(token);
    } catch {
      // getClaims throws on tokens it cannot even decode.
      return null;
    }

    if (result.error) {
      // The auth server could not be reached: that is our problem, not a bad token.
      if (result.error.name === 'AuthRetryableFetchError') {
        throw new HttpError(503, 'auth_unavailable', 'Authentication service is unavailable');
      }
      return null;
    }

    const userId = result.data?.claims.sub;
    return userId ? { userId } : null;
  };
}
