import { Router } from 'express';
import {
  listTimeEntriesQuerySchema,
  startTimerSchema,
  type ListTimeEntriesQuery,
  type StartTimerData,
} from '@todo/shared';
import { getAuth } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { getRunning, listTimeEntries, startTimer, stopTimer } from '../services/timeEntries';

export const timeEntriesRouter = Router();

timeEntriesRouter.get(
  '/time-entries',
  validate({ query: listTimeEntriesQuerySchema }),
  async (req, res) => {
    const { supabase } = getAuth(req);
    const data = await listTimeEntries(supabase, req.query as unknown as ListTimeEntriesQuery);
    res.json({ data });
  },
);

timeEntriesRouter.get('/time-entries/running', async (req, res) => {
  const { supabase } = getAuth(req);
  const data = await getRunning(supabase);
  res.json({ data });
});

timeEntriesRouter.post(
  '/time-entries/start',
  validate({ body: startTimerSchema }),
  async (req, res) => {
    const { supabase } = getAuth(req);
    const data = await startTimer(supabase, req.body as StartTimerData);
    res.status(201).json({ data });
  },
);

// Takes no input. `data` is the saved entry, or null when no timer was running.
timeEntriesRouter.post('/time-entries/stop', async (req, res) => {
  const { supabase } = getAuth(req);
  const data = await stopTimer(supabase);
  res.json({ data });
});
