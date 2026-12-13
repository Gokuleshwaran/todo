import { Router } from 'express';
import { healthSchema, type Health } from '@todo/shared';

export const healthRouter = Router();

healthRouter.get('/health', (_req, res) => {
  const data: Health = healthSchema.parse({ status: 'ok' });
  res.json({ data });
});
