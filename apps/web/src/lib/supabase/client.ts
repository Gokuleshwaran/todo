import { createBrowserClient } from '@supabase/ssr';
import type { SupabaseClient } from '@supabase/supabase-js';

/**
 * Supabase client for the browser. Used for authentication only: all data
 * goes through the Express API.
 */
export function createSupabaseBrowserClient(): SupabaseClient {
  // These have to be read as literal property accesses so Next.js can inline them.
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    throw new Error(
      'NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY must be set. ' +
        'Copy apps/web/.env.example to apps/web/.env.local and fill in the values.',
    );
  }

  return createBrowserClient(url, anonKey);
}
