import { Router } from 'express';
import {
  createTimeEntrySchema,
  listTimeEntriesQuerySchema,
  startTimerSchema,
  timeEntryIdParamsSchema,
  updateTimeEntrySchema,
  type CreateTimeEntryInput,
  type ListTimeEntriesQuery,
  type StartTimerData,
  type UpdateTimeEntryInput,
} from '@todo/shared';
import { getAuth } from '../middleware/auth';
import { validate } from '../middleware/validate';
import {
  createTimeEntry,
  deleteTimeEntry,
  getRunning,
  listTimeEntries,
  startTimer,
  stopTimer,
  updateTimeEntry,
} from '../services/timeEntries';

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

timeEntriesRouter.post(
  '/time-entries',
  validate({ body: createTimeEntrySchema }),
  async (req, res) => {
    const { supabase } = getAuth(req);
    const data = await createTimeEntry(supabase, req.body as CreateTimeEntryInput);
    res.status(201).json({ data });
  },
);

timeEntriesRouter.patch(
  '/time-entries/:id',
  validate({ params: timeEntryIdParamsSchema, body: updateTimeEntrySchema }),
  async (req, res) => {
    const { supabase } = getAuth(req);
    const data = await updateTimeEntry(
      supabase,
      String(req.params.id),
      req.body as UpdateTimeEntryInput,
    );
    res.json({ data });
  },
);

timeEntriesRouter.delete(
  '/time-entries/:id',
  validate({ params: timeEntryIdParamsSchema }),
  async (req, res) => {
    const { supabase } = getAuth(req);
    await deleteTimeEntry(supabase, String(req.params.id));
    res.status(204).end();
  },
);
