import express, { type Express } from 'express';
import { healthSchema, type Health } from '@todo/shared';

export function createApp(): Express {
  const app = express();

  app.use(express.json());

  app.get('/api/v1/health', (_req, res) => {
    const data: Health = healthSchema.parse({ status: 'ok' });
    res.json({ data });
  });

  return app;
}
