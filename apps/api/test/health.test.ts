import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { apiErrorSchema } from '@todo/shared';
import { createApp } from '../src/app';
import { testEnv } from './helpers/testEnv';

const app = createApp(testEnv);

describe('GET /api/v1/health', () => {
  it('returns ok in the data envelope', async () => {
    const res = await request(app).get('/api/v1/health');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ data: { status: 'ok' } });
  });
});

describe('unknown routes', () => {
  it('returns 404 in the error format', async () => {
    const res = await request(app).get('/api/v1/does-not-exist');

    expect(res.status).toBe(404);
    expect(apiErrorSchema.safeParse(res.body).success).toBe(true);
    expect(res.body.error.code).toBe('not_found');
  });
});

describe('security headers and CORS', () => {
  it('sets helmet headers and hides x-powered-by', async () => {
    const res = await request(app).get('/api/v1/health');

    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-powered-by']).toBeUndefined();
  });

  it('allows only WEB_ORIGIN', async () => {
    const res = await request(app).get('/api/v1/health').set('Origin', 'https://evil.example.com');

    expect(res.headers['access-control-allow-origin']).toBe(testEnv.WEB_ORIGIN);
  });
});
