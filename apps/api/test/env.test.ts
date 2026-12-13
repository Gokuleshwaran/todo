import { describe, expect, it } from 'vitest';
import { EnvError, loadEnv } from '../src/config/env';

const valid = {
  PORT: '4000',
  WEB_ORIGIN: 'http://localhost:3000',
  SUPABASE_URL: 'http://127.0.0.1:54321',
  SUPABASE_ANON_KEY: 'anon',
};

describe('loadEnv', () => {
  it('returns typed values when everything is set', () => {
    expect(loadEnv(valid)).toEqual({ ...valid, PORT: 4000 });
  });

  it('names every missing variable', () => {
    const { SUPABASE_URL: _url, SUPABASE_ANON_KEY: _key, ...partial } = valid;

    expect(() => loadEnv(partial)).toThrow(EnvError);
    try {
      loadEnv(partial);
    } catch (error) {
      expect((error as EnvError).problems).toEqual([
        'SUPABASE_URL is missing',
        'SUPABASE_ANON_KEY is missing',
      ]);
    }
  });

  it('reports an invalid value', () => {
    expect(() => loadEnv({ ...valid, WEB_ORIGIN: 'not a url' })).toThrow(/WEB_ORIGIN is invalid/);
  });
});
