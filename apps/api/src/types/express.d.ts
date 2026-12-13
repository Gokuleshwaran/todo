import type { SupabaseClient } from '@supabase/supabase-js';

declare global {
  namespace Express {
    interface Request {
      /** Set by `requireAuth` once the access token has been verified. */
      auth?: { userId: string; token: string };
      /** Per-request Supabase client carrying the caller's token, set by `requireAuth`. */
      supabase?: SupabaseClient;
    }
  }
}

export {};
