import express from 'express';
import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { HttpError } from '../src/lib/httpError';
import { errorHandler, notFoundHandler } from '../src/middleware/error';

function buildApp() {
  const app = express();
  app.use(express.json());
  app.get('/teapot', () => {
    throw new HttpError(418, 'teapot', 'I am a teapot');
  });
  app.get('/boom', () => {
    throw new Error('database password is hunter2');
  });
  app.get('/async-boom', async () => {
    throw new Error('async secret');
  });
  app.post('/echo', (req, res) => {
    res.json({ data: req.body });
  });
  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('error middleware', () => {
  it('formats an HttpError with its status and code', async () => {
    const res = await request(buildApp()).get('/teapot');

    expect(res.status).toBe(418);
    expect(res.body).toEqual({ error: { code: 'teapot', message: 'I am a teapot' } });
  });

  it('returns a generic 500 without leaking the error', async () => {
    const logged = vi.spyOn(console, 'error').mockImplementation(() => undefined);

    const res = await request(buildApp()).get('/boom');

    expect(res.status).toBe(500);
    expect(res.body).toEqual({
      error: { code: 'internal_error', message: 'Something went wrong' },
    });
    expect(JSON.stringify(res.body)).not.toContain('hunter2');
    expect(res.text).not.toContain('at ');
    expect(logged).toHaveBeenCalledOnce();
  });

  it('handles errors thrown from async handlers', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);

    const res = await request(buildApp()).get('/async-boom');

    expect(res.status).toBe(500);
    expect(res.body.error.code).toBe('internal_error');
  });

  it('returns 400 for a malformed JSON body', async () => {
    const res = await request(buildApp())
      .post('/echo')
      .set('Content-Type', 'application/json')
      .send('{"title": ');

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('invalid_body');
  });

  it('returns 404 for an unknown route', async () => {
    const res = await request(buildApp()).get('/nope');

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('not_found');
  });
});
