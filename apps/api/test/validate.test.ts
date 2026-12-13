import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { errorHandler } from '../src/middleware/error';
import { validate } from '../src/middleware/validate';

function buildApp() {
  const app = express();
  app.use(express.json());
  app.post(
    '/items/:id',
    validate({
      params: z.object({ id: z.uuid() }),
      query: z.object({ limit: z.coerce.number().int().min(1).default(10) }),
      body: z.object({ title: z.string().min(1) }),
    }),
    (req, res) => {
      res.json({ data: { params: req.params, query: req.query, body: req.body } });
    },
  );
  app.use(errorHandler);
  return app;
}

const id = '3f2b1c9e-8d4a-4f6b-9c2d-1a2b3c4d5e6f';

describe('validate middleware', () => {
  it('passes parsed params, query and body to the handler', async () => {
    const res = await request(buildApp())
      .post(`/items/${id}?limit=5`)
      .send({ title: 'Write tests', extra: 'dropped' });

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({
      params: { id },
      query: { limit: 5 },
      body: { title: 'Write tests' },
    });
  });

  it('applies schema defaults', async () => {
    const res = await request(buildApp()).post(`/items/${id}`).send({ title: 'x' });

    expect(res.body.data.query).toEqual({ limit: 10 });
  });

  it('returns 400 with one detail per invalid field', async () => {
    const res = await request(buildApp()).post('/items/not-a-uuid?limit=0').send({ title: '' });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('validation_error');
    const paths = res.body.error.details.map((detail: { path: string }) => detail.path);
    expect(paths).toEqual(['params.id', 'query.limit', 'body.title']);
  });
});
