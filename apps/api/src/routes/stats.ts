import { Router } from 'express';
import { statsQuerySchema, type StatsQuery } from '@todo/shared';
import { getAuth } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { getStats } from '../services/stats';

export const statsRouter = Router();

statsRouter.get('/stats', validate({ query: statsQuerySchema }), async (req, res) => {
  const { supabase } = getAuth(req);
  const { today, days } = req.query as unknown as StatsQuery;
  const data = await getStats(supabase, today, days);
  res.json({ data });
});
