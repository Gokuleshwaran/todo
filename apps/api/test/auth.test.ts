import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { apiErrorSchema } from '@todo/shared';
import { createApp } from '../src/app';
import { getAuth, requireAuth } from '../src/middleware/auth';
import { errorHandler } from '../src/middleware/error';
import { createFakeAuth } from './helpers/fakeAuth';
import { FakeDatabase } from './helpers/fakeSupabase';
import { testEnv } from './helpers/testEnv';

const alice = 'user-alice';
const bob = 'user-bob';
const db = new FakeDatabase();
const auth = createFakeAuth(db, { 'alice-token': alice, 'bob-token': bob });

function buildProtectedApp() {
  const app = express();
  app.use(requireAuth(auth));
  app.get('/whoami', async (req, res) => {
    const { userId, token, supabase } = getAuth(req);
    const { data } = await supabase.from('tasks').select();
    res.json({ data: { userId, token, tasks: data } });
  });
  app.use(errorHandler);
  return app;
}

function expectUnauthorized(res: request.Response) {
  expect(res.status).toBe(401);
  expect(apiErrorSchema.safeParse(res.body).success).toBe(true);
  expect(res.body.error.code).toBe('unauthorized');
}

describe('requireAuth', () => {
  it('rejects a request with no token', async () => {
    expectUnauthorized(await request(buildProtectedApp()).get('/whoami'));
  });

  it.each([
    ['no scheme', 'alice-token'],
    ['wrong scheme', 'Basic alice-token'],
    ['empty bearer', 'Bearer '],
    ['extra parts', 'Bearer alice-token extra'],
  ])('rejects a malformed header (%s)', async (_name, header) => {
    expectUnauthorized(
      await request(buildProtectedApp()).get('/whoami').set('Authorization', header),
    );
  });

  it('rejects an invalid or expired token', async () => {
    const res = await request(buildProtectedApp())
      .get('/whoami')
      .set('Authorization', 'Bearer expired-or-forged');

    expectUnauthorized(res);
    expect(res.body.error.message).toBe('Invalid or expired token');
  });

  it('sets the user id and a per-request client that only sees that user', async () => {
    db.reset();
    db.seed('tasks', [
      { id: 't-alice', title: "Alice's", user_id: alice },
      { id: 't-bob', title: "Bob's", user_id: bob },
    ]);

    const res = await request(buildProtectedApp())
      .get('/whoami')
      .set('Authorization', 'Bearer alice-token');

    expect(res.status).toBe(200);
    expect(res.body.data.userId).toBe(alice);
    expect(res.body.data.token).toBe('alice-token');
    expect(res.body.data.tasks).toMatchObject([{ id: 't-alice' }]);
  });

  it('accepts the bearer scheme in any case', async () => {
    const res = await request(buildProtectedApp())
      .get('/whoami')
      .set('Authorization', 'bearer bob-token');

    expect(res.body.data.userId).toBe(bob);
  });

  it('answers 500, not 401, when the verifier itself fails', async () => {
    const app = express();
    app.use(
      requireAuth({
        ...auth,
        verifyToken: async () => {
          throw new Error('auth server down');
        },
      }),
    );
    app.use(errorHandler);

    const res = await request(app).get('/whoami').set('Authorization', 'Bearer alice-token');

    expect(res.status).toBe(500);
    expect(res.body.error.code).toBe('internal_error');
  });
});

describe('API app authentication', () => {
  const app = createApp(testEnv, auth);

  it('leaves /health open', async () => {
    const res = await request(app).get('/api/v1/health');

    expect(res.status).toBe(200);
  });

  it('requires a token on every other /api/v1 path', async () => {
    expectUnauthorized(await request(app).get('/api/v1/not-a-route'));
    expectUnauthorized(
      await request(app).get('/api/v1/not-a-route').set('Authorization', 'Bearer nonsense'),
    );
  });

  it('lets a valid token through to routing', async () => {
    const res = await request(app)
      .get('/api/v1/not-a-route')
      .set('Authorization', 'Bearer alice-token');

    // Reaching the 404 handler proves the token was accepted.
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('not_found');
  });
});
