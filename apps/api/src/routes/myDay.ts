import { Router } from 'express';
import { myDayQuerySchema, type MyDayQuery } from '@todo/shared';
import { getAuth } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { getMyDay } from '../services/my-day';

export const myDayRouter = Router();

myDayRouter.get('/my-day', validate({ query: myDayQuerySchema }), async (req, res) => {
  const { supabase } = getAuth(req);
  const { today } = req.query as unknown as MyDayQuery;
  const data = await getMyDay(supabase, today);
  res.json({ data });
});
