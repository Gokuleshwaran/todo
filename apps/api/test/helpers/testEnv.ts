import type { Env } from '../../src/config/env';

export const testEnv: Env = {
  PORT: 4000,
  WEB_ORIGIN: 'http://localhost:3000',
  SUPABASE_URL: 'http://127.0.0.1:54321',
  SUPABASE_ANON_KEY: 'test-anon-key',
};
